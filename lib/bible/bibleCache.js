import {
  IDB_STORES,
  idbClearStore,
  idbDeleteRecord,
  idbGetAllRecords,
  idbGetRecord,
  idbPutRecord,
  pruneIndexedDbChapters,
  supportsIndexedDb,
} from "@/lib/storage/indexedDbStore";

/**
 * Multi-layer Bible caching utilities:
 * - L1: Bounded in-memory TimedLRUCache with concurrent request deduplication
 * - L2 (Browser): Bounded IndexedDB offline chapter store (250 chapters, 30-day TTL)
 * - Fallback (when IndexedDB is unavailable): Small 20-chapter LocalStorage fallback
 *
 * Clearing chapter caches NEVER touches personal user data or pre-restore safety snapshots.
 */

export class TimedLRUCache {
  constructor({ maxEntries = 250, defaultTtlMs = 24 * 60 * 60 * 1000 } = {}) {
    this.maxEntries = maxEntries;
    this.defaultTtlMs = defaultTtlMs;
    this.store = new Map();
    this.inFlight = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      coalesced: 0,
    };
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses += 1;
      return undefined;
    }
    if (entry.expiresAt !== Infinity && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses += 1;
      return undefined;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    this.stats.hits += 1;
    return entry.value;
  }

  has(key) {
    return this.get(key) !== undefined;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    const expiresAt = ttlMs === Infinity ? Infinity : Date.now() + ttlMs;
    if (this.store.has(key)) {
      this.store.delete(key);
    }
    this.store.set(key, { value, expiresAt });
    this.stats.sets += 1;

    while (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      this.store.delete(oldestKey);
    }
    return value;
  }

  delete(key) {
    return this.store.delete(key);
  }

  clear() {
    this.store.clear();
    this.inFlight.clear();
  }

  async coalesce(key, loaderFn, ttlMs = this.defaultTtlMs) {
    const cached = this.get(key);
    if (cached !== undefined) {
      return { value: cached, cached: true };
    }

    if (this.inFlight.has(key)) {
      this.stats.coalesced += 1;
      const value = await this.inFlight.get(key);
      return { value, cached: true };
    }

    const promise = (async () => {
      try {
        const result = await loaderFn();
        this.set(key, result, ttlMs);
        return result;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    const value = await promise;
    return { value, cached: false };
  }

  getStats() {
    return {
      ...this.stats,
      entries: this.store.size,
      pending: this.inFlight.size,
    };
  }
}

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;
const FIVE_MINUTES = 5 * 60 * 1000;
const OFFLINE_IDB_TTL_MS = 30 * ONE_DAY;
const OFFLINE_IDB_LIMIT = 250;

export const serverBibleCaches = {
  translations: new TimedLRUCache({ maxEntries: 12, defaultTtlMs: ONE_DAY }),
  books: new TimedLRUCache({ maxEntries: 64, defaultTtlMs: ONE_DAY }),
  chapters: new TimedLRUCache({ maxEntries: 1500, defaultTtlMs: ONE_DAY }),
  search: new TimedLRUCache({ maxEntries: 200, defaultTtlMs: FIVE_MINUTES }),
};

export const clientBibleCaches = {
  translations: new TimedLRUCache({ maxEntries: 8, defaultTtlMs: ONE_HOUR }),
  books: new TimedLRUCache({ maxEntries: 32, defaultTtlMs: ONE_HOUR }),
  chapters: new TimedLRUCache({ maxEntries: 250, defaultTtlMs: ONE_HOUR }),
  search: new TimedLRUCache({ maxEntries: 80, defaultTtlMs: FIVE_MINUTES }),
};

const CLIENT_DISK_CACHE_KEY = "verseflow:chapter-cache:v1";
const CLIENT_DISK_LIMIT = 20;
const CLIENT_DISK_TTL_MS = 7 * ONE_DAY;
let legacyMigrated = false;

/**
 * Migrate any legacy chapter blobs out of LocalStorage into IndexedDB so personal user data
 * preserves its full 5 MB LocalStorage quota.
 */
export async function migrateLegacyChapterCacheToIdb() {
  if (legacyMigrated || typeof window === "undefined" || !window.localStorage) return;
  legacyMigrated = true;
  if (!supportsIndexedDb()) return;

  try {
    const raw = window.localStorage.getItem(CLIENT_DISK_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      for (const [cacheKey, entry] of Object.entries(parsed)) {
        if (!entry?.data) continue;
        await idbPutRecord(IDB_STORES.CHAPTERS, {
          cacheKey,
          translationId: entry.data.translationId || "ENGWEBP",
          bookId: entry.data.bookId || entry.data.book?.id || "",
          chapter: Number(entry.data.chapter) || 1,
          cachedAt: entry.cachedAt || Date.now(),
          lastAccessedAt: entry.cachedAt || Date.now(),
          data: entry.data,
        });
      }
      await pruneIndexedDbChapters({
        maxEntries: OFFLINE_IDB_LIMIT,
        ttlMs: OFFLINE_IDB_TTL_MS,
      });
    }
    window.localStorage.removeItem(CLIENT_DISK_CACHE_KEY);
  } catch {
    // Never delete unmigrated fallback if migration threw
  }
}

export function readClientPersistentChapter(cacheKey) {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(CLIENT_DISK_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const entry = parsed?.[cacheKey];
    if (!entry) return null;
    if (entry.cachedAt && Date.now() - entry.cachedAt > CLIENT_DISK_TTL_MS) {
      return null;
    }
    return entry.data || null;
  } catch {
    return null;
  }
}

export function writeClientPersistentChapter(cacheKey, data) {
  if (typeof window === "undefined" || !window.localStorage || !data) return;
  try {
    const raw = window.localStorage.getItem(CLIENT_DISK_CACHE_KEY);
    const store = raw ? JSON.parse(raw) : {};
    store[cacheKey] = {
      cachedAt: Date.now(),
      data,
    };

    const keys = Object.keys(store);
    if (keys.length > CLIENT_DISK_LIMIT) {
      keys
        .sort((a, b) => (store[a]?.cachedAt || 0) - (store[b]?.cachedAt || 0))
        .slice(0, keys.length - CLIENT_DISK_LIMIT)
        .forEach((k) => {
          delete store[k];
        });
    }

    window.localStorage.setItem(CLIENT_DISK_CACHE_KEY, JSON.stringify(store));
  } catch {
    // Gracefully ignore storage quota restrictions
  }
}

export async function readOfflineChapterFromStore(cacheKey, { allowExpired = false } = {}) {
  await migrateLegacyChapterCacheToIdb();

  if (supportsIndexedDb()) {
    const entry = await idbGetRecord(IDB_STORES.CHAPTERS, cacheKey);
    if (entry?.data) {
      const expired =
        !allowExpired && entry.cachedAt && Date.now() - entry.cachedAt > OFFLINE_IDB_TTL_MS;
      if (expired) {
        await idbDeleteRecord(IDB_STORES.CHAPTERS, cacheKey);
        return null;
      }
      idbPutRecord(IDB_STORES.CHAPTERS, {
        ...entry,
        lastAccessedAt: Date.now(),
      }).catch(() => {});
      return entry.data;
    }
  }

  return readClientPersistentChapter(cacheKey);
}

export async function writeOfflineChapterToStore(cacheKey, data) {
  if (!data) return;
  if (supportsIndexedDb()) {
    await idbPutRecord(IDB_STORES.CHAPTERS, {
      cacheKey,
      translationId: data.translationId || "ENGWEBP",
      bookId: data.bookId || data.book?.id || "",
      chapter: Number(data.chapter) || 1,
      cachedAt: Date.now(),
      lastAccessedAt: Date.now(),
      data,
    });
    await pruneIndexedDbChapters({
      maxEntries: OFFLINE_IDB_LIMIT,
      ttlMs: OFFLINE_IDB_TTL_MS,
    });
    return;
  }

  writeClientPersistentChapter(cacheKey, data);
}

export async function getOfflineChapterCacheReport() {
  if (supportsIndexedDb()) {
    await migrateLegacyChapterCacheToIdb();
    const entries = await idbGetAllRecords(IDB_STORES.CHAPTERS);
    const byTranslation = {};
    const keys = [];
    for (const entry of entries) {
      const tx = entry.translationId || "ENGWEBP";
      byTranslation[tx] = (byTranslation[tx] || 0) + 1;
      if (entry.bookId && entry.chapter) {
        keys.push(`${entry.bookId}:${entry.chapter}`);
      }
    }
    return {
      backend: "indexeddb",
      chapterCount: entries.length,
      maxChapters: OFFLINE_IDB_LIMIT,
      byTranslation,
      cachedChapterCoords: keys,
    };
  }

  let fallbackCount = 0;
  const cachedChapterCoords = [];
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(CLIENT_DISK_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        fallbackCount = Object.keys(parsed).length;
        for (const entry of Object.values(parsed)) {
          if (entry?.data?.bookId && entry?.data?.chapter) {
            cachedChapterCoords.push(`${entry.data.bookId}:${entry.data.chapter}`);
          }
        }
      }
    } catch {
      // Ignore error
    }
  }

  return {
    backend: "localstorage-fallback",
    chapterCount: fallbackCount,
    maxChapters: CLIENT_DISK_LIMIT,
    byTranslation: {},
    cachedChapterCoords,
  };
}

export function clearClientPersistentChapters() {
  clientBibleCaches.translations.clear();
  clientBibleCaches.books.clear();
  clientBibleCaches.chapters.clear();
  clientBibleCaches.search.clear();
  if (supportsIndexedDb()) {
    idbClearStore(IDB_STORES.CHAPTERS).catch(() => {});
  }
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.removeItem(CLIENT_DISK_CACHE_KEY);
    } catch {
      // Ignore storage error
    }
  }
}
