/**
 * Multi-layer Bible caching utilities with TTL expiration, bounded LRU eviction,
 * concurrent in-flight request deduplication, and safe browser LocalStorage chapter caching.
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
    // Refresh recency for LRU ordering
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
const CLIENT_DISK_LIMIT = 30;
const CLIENT_DISK_TTL_MS = 7 * ONE_DAY;

/**
 * Optional bounded offline chapter cache in browser LocalStorage (never overflows quota).
 */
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

export function clearClientPersistentChapters() {
  clientBibleCaches.translations.clear();
  clientBibleCaches.books.clear();
  clientBibleCaches.chapters.clear();
  clientBibleCaches.search.clear();
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.removeItem(CLIENT_DISK_CACHE_KEY);
    } catch {
      // Ignore storage error
    }
  }
}
