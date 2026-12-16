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
  MOMENT_LIKES: "verseflow:moment-likes:v1",
  MOMENT_AMENS: "verseflow:moment-amens:v1",
  CUSTOM_VIDEO_REELS: "verseflow:custom-video-reels:v1",
  WATCHED_VIDEO_REELS: "verseflow:watched-video-reels:v1",
  COMPETITION: "verseflow:competition:v1",
};

const USER_SCOPED_KEYS = new Set([
  STORAGE_KEYS.PREFERENCES,
  STORAGE_KEYS.BOOKMARKS,
  STORAGE_KEYS.COLLECTIONS,
  STORAGE_KEYS.NOTES,
  STORAGE_KEYS.HIGHLIGHTS,
  STORAGE_KEYS.PROGRESS,
  STORAGE_KEYS.PLANS,
  STORAGE_KEYS.SEARCH_HISTORY,
  STORAGE_KEYS.FAVORITE_BOOKS,
  STORAGE_KEYS.MEMORIZE_PROGRESS,
  STORAGE_KEYS.PRAYERS,
  STORAGE_KEYS.MOMENT_LIKES,
  STORAGE_KEYS.MOMENT_AMENS,
  STORAGE_KEYS.CUSTOM_VIDEO_REELS,
  STORAGE_KEYS.WATCHED_VIDEO_REELS,
  STORAGE_KEYS.COMPETITION,
]);

const STORAGE_EVENT = "verseflow:storage-update";
const STORAGE_ERROR_EVENT = "verseflow:storage-error";
const STORAGE_SCOPE_EVENT = "verseflow:storage-scope-change";
const snapshotCache = new Map();
let activeScopeId = "guest";
let suppressUserSyncEvents = false;

function hashScopeToken(userId) {
  const str = String(userId || "").trim().toLowerCase();
  if (!str || str === "guest") return "guest";
  let h1 = 2166136261;
  let h2 = 5381;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 16777619);
    h2 = Math.imul(h2, 33) ^ code;
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

export function getActiveStorageScope() {
  return activeScopeId;
}

export function resolveScopedStorageKey(baseKey, scopeId = activeScopeId) {
  if (!scopeId || scopeId === "guest" || !USER_SCOPED_KEYS.has(baseKey)) {
    return baseKey;
  }
  return `${baseKey}:u:${scopeId}`;
}

/**
 * Switch the active personal storage scope ("guest" or a hashed signed-in user ID).
 * Keeps guest storage intact at legacy keys and notifies all hooks to reload.
 */
export function setActiveStorageScope(userId) {
  const nextScope = hashScopeToken(userId);
  if (nextScope === activeScopeId) return activeScopeId;
  activeScopeId = nextScope;
  snapshotCache.clear();
  if (isBrowser()) {
    try {
      window.dispatchEvent(
        new CustomEvent(STORAGE_SCOPE_EVENT, {
          detail: { scopeId: activeScopeId },
        })
      );
    } catch {
      // Ignore dispatch failure
    }
  }
  return activeScopeId;
}

/**
 * Run synchronous storage updates without triggering remote account push loops.
 */
export function withSuppressedUserSync(fn) {
  const prev = suppressUserSyncEvents;
  suppressUserSyncEvents = true;
  try {
    return fn();
  } finally {
    suppressUserSyncEvents = prev;
  }
}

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
  const actualKey = resolveScopedStorageKey(key);
  try {
    const raw = window.localStorage.getItem(actualKey);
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
  const actualKey = resolveScopedStorageKey(key);
  let raw = null;
  try {
    raw = window.localStorage.getItem(actualKey);
    if (raw === null || raw === undefined) {
      return fallback;
    }
    const cached = snapshotCache.get(actualKey);
    if (
      cached &&
      cached.raw === raw &&
      cached.fallback === fallback &&
      cached.normalize === normalize
    ) {
      return cached.value;
    }
    const candidate = JSON.parse(raw);
    const parsed = normalize ? normalize(candidate, fallback) : candidate;
    snapshotCache.set(actualKey, { raw, fallback, normalize, value: parsed });
    return parsed;
  } catch (err) {
    if (raw) quarantineCorruptEntry(actualKey, raw);
    emitStorageError(key, "parse_error", err?.message || "Corrupted local record");
    return fallback;
  }
}

export function writeStorage(key, value) {
  if (!isBrowser()) return false;
  if (value === undefined) {
    return removeStorage(key);
  }
  const actualKey = resolveScopedStorageKey(key);
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(actualKey, serialized);
    // Invalidate cache so subscribers normalize the updated payload on next snapshot read
    snapshotCache.delete(actualKey);
    window.dispatchEvent(
      new CustomEvent(STORAGE_EVENT, {
        detail: {
          key,
          actualKey,
          value,
          userScoped: USER_SCOPED_KEYS.has(key),
          silent: suppressUserSyncEvents,
        },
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
  const actualKey = resolveScopedStorageKey(key);
  try {
    window.localStorage.removeItem(actualKey);
    snapshotCache.delete(actualKey);
    window.dispatchEvent(
      new CustomEvent(STORAGE_EVENT, {
        detail: {
          key,
          actualKey,
          value: null,
          userScoped: USER_SCOPED_KEYS.has(key),
          silent: suppressUserSyncEvents,
        },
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

  const handleScopeChange = () => {
    if (USER_SCOPED_KEYS.has(key)) {
      callback();
    }
  };

  const handleNative = (event) => {
    const actualKey = resolveScopedStorageKey(key);
    if (event.key === actualKey) {
      snapshotCache.delete(actualKey);
      try {
        callback(event.newValue ? JSON.parse(event.newValue) : null);
      } catch {
        callback(null);
      }
    }
  };

  window.addEventListener(STORAGE_EVENT, handleCustom);
  window.addEventListener(STORAGE_SCOPE_EVENT, handleScopeChange);
  window.addEventListener("storage", handleNative);

  return () => {
    window.removeEventListener(STORAGE_EVENT, handleCustom);
    window.removeEventListener(STORAGE_SCOPE_EVENT, handleScopeChange);
    window.removeEventListener("storage", handleNative);
  };
}

/**
 * Subscribe to user-driven writes on personal account-scoped storage keys.
 */
export function subscribeUserDataChanges(callback) {
  if (!isBrowser()) return () => {};
  const handler = (event) => {
    if (event.detail?.userScoped && !event.detail?.silent) {
      callback(event.detail);
    }
  };
  window.addEventListener(STORAGE_EVENT, handler);
  return () => window.removeEventListener(STORAGE_EVENT, handler);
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
