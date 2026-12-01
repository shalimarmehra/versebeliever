"use client";

import { useSyncExternalStore } from "react";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";

function subscribeOnlineStatus(callback) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getClientOnlineSnapshot() {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine !== false;
}

function getServerOnlineSnapshot() {
  return true;
}

/**
 * SSR/hydration-safe network connectivity hook.
 * Always reports `true` during SSR and initial hydration, then tracks live navigator.onLine.
 */
export function useNetworkStatus() {
  const hydrated = useIsHydrated();
  const rawOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getClientOnlineSnapshot,
    getServerOnlineSnapshot
  );

  return {
    isOnline: hydrated ? rawOnline : true,
    hydrated,
  };
}
