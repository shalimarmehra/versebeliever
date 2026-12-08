/**
 * Safe, event-synchronized LocalStorage utilities for VerseFlow.
 * Never throws in SSR or restricted storage environments, quarantines malformed
 * payloads instead of discarding them, and emits storage error notifications on quota failures.
 */

export const STORAGE_KEYS = {
  PREFERENCES: "verseflow:preferences:v1",
  BOOKMARKS: "verseflow:bookmarks:v1",
  COLLECTIONS: "verseflow:collections:v1",
  NOTES: "verseflow:notes:v1",
  HIGHLIGHTS: "verseflow:highlights:v1",
  PROGRESS: "verseflow:progress:v1",
  PLANS: "verseflow:plans:v1",
  SEARCH_HISTORY: "verseflow:search-history:v1",
  FAVORITE_BOOKS: "verseflow:favorite-books:v1",
  CUSTOM_DATASET: "verseflow:custom-dataset:v1",
  DEVICE_ID: "verseflow:device-id:v1",
  MEMORIZE_PROGRESS: "verseflow:memorize:v1",
  PRAYERS: "verseflow:prayers:v1",
};

const STORAGE_EVENT = "verseflow:storage-update";
const STORAGE_ERROR_EVENT = "verseflow:storage-error";
const snapshotCache = new Map();

export function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function emitStorageError(key, reason, error) {
  if (!isBrowser()) return;
  try {
    window.dispatchEvent(
      new CustomEvent(STORAGE_ERROR_EVENT, {
        detail: { key, reason, error },
      })
    );
  } catch {
    // Ignore dispatch failure
  }
}

function quarantineCorruptEntry(key, rawValue) {
  if (!isBrowser() || typeof rawValue !== "string") return;
  try {
    const backupKey = `${key}:corrupt-backup`;
    if (!window.localStorage.getItem(backupKey)) {
      window.localStorage.setItem(backupKey, rawValue.slice(0, 64000));
    }
  } catch {
    // Ignore backup failure
  }
}

export function readStorage(key, fallback) {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Returns a referentially stable parsed value for React useSyncExternalStore
 * by caching against the raw serialized string stored in LocalStorage.
 */
export function readStorageSnapshot(key, fallback, normalize) {
  if (!isBrowser()) return fallback;
  let raw = null;
  try {
    raw = window.localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value;
    }
    let parsed = fallback;
    if (raw !== null && raw !== undefined) {
      const candidate = JSON.parse(raw);
      parsed = normalize ? normalize(candidate, fallback) : candidate;
    }
    snapshotCache.set(key, { raw, value: parsed });
    return parsed;
  } catch (err) {
    if (raw) quarantineCorruptEntry(key, raw);
    emitStorageError(key, "parse_error", err?.message || "Corrupted local record");
    return fallback;
  }
}

export function writeStorage(key, value) {
  if (!isBrowser()) return false;
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    snapshotCache.set(key, { raw: serialized, value });
    window.dispatchEvent(
      new CustomEvent(STORAGE_EVENT, {
        detail: { key, value },
      })
    );
    return true;
  } catch (err) {
    emitStorageError(
      key,
      err?.name === "QuotaExceededError" ? "quota_exceeded" : "write_failed",
      err?.message || "Could not persist data to browser storage"
    );
    return false;
  }
}

export function removeStorage(key) {
  if (!isBrowser()) return false;
  try {
    window.localStorage.removeItem(key);
    snapshotCache.delete(key);
    window.dispatchEvent(
      new CustomEvent(STORAGE_EVENT, {
        detail: { key, value: null },
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function subscribeStorage(key, callback) {
  if (!isBrowser()) return () => {};

  const handleCustom = (event) => {
    if (event.detail?.key === key) {
      callback(event.detail.value);
    }
  };

  const handleNative = (event) => {
    if (event.key === key) {
      snapshotCache.delete(key);
      try {
        callback(event.newValue ? JSON.parse(event.newValue) : null);
      } catch {
        callback(null);
      }
    }
  };

  window.addEventListener(STORAGE_EVENT, handleCustom);
  window.addEventListener("storage", handleNative);

  return () => {
    window.removeEventListener(STORAGE_EVENT, handleCustom);
    window.removeEventListener("storage", handleNative);
  };
}

export function subscribeStorageErrors(callback) {
  if (!isBrowser()) return () => {};
  const handler = (event) => callback(event.detail);
  window.addEventListener(STORAGE_ERROR_EVENT, handler);
  return () => window.removeEventListener(STORAGE_ERROR_EVENT, handler);
}

/**
 * Inspect browser LocalStorage consumption across VerseFlow keys (bytes) for diagnostics.
 */
export function getLocalStorageUsageReport() {
  if (!isBrowser()) {
    return { totalBytes: 0, keysCount: 0, breakdown: {} };
  }
  const breakdown = {};
  let totalBytes = 0;
  let keysCount = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith("verseflow:")) continue;
      const val = window.localStorage.getItem(k) || "";
      const bytes = (k.length + val.length) * 2;
      totalBytes += bytes;
      keysCount += 1;
      breakdown[k] = bytes;
    }
  } catch {
    // Ignore storage inspection failure
  }
  return { totalBytes, keysCount, breakdown };
}
