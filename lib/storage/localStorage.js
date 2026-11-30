/**
 * Safe, event-synchronized LocalStorage utilities for VerseFlow.
 * Never throws in SSR or restricted storage environments.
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
};

const STORAGE_EVENT = "verseflow:storage-update";
const snapshotCache = new Map();

export function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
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
  try {
    const raw = window.localStorage.getItem(key);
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
  } catch {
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
  } catch {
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
