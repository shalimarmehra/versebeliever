"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  readStorageSnapshot,
  removeStorage,
  subscribeStorage,
  writeStorage,
} from "@/lib/storage/localStorage";

const noopSubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export function useIsHydrated() {
  return useSyncExternalStore(noopSubscribe, getClientHydrated, getServerHydrated);
}

export function useLocalStorageValue(key, fallback, normalize) {
  const hydrated = useIsHydrated();

  const subscribe = useCallback(
    (onStoreChange) => subscribeStorage(key, onStoreChange),
    [key]
  );

  const getSnapshot = useCallback(
    () => readStorageSnapshot(key, fallback, normalize),
    [key, fallback, normalize]
  );

  const getServerSnapshot = useCallback(() => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (nextOrUpdater) => {
      const current = readStorageSnapshot(key, fallback, normalize);
      const next =
        typeof nextOrUpdater === "function" ? nextOrUpdater(current) : nextOrUpdater;
      writeStorage(key, next);
      return next;
    },
    [key, fallback, normalize]
  );

  const resetValue = useCallback(() => {
    removeStorage(key);
  }, [key]);

  return [value, setValue, { hydrated, resetValue }];
}
