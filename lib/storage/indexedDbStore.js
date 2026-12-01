/**
 * Lightweight IndexedDB Offline Store for VerseFlow
 *
 * Keeps larger datasets (offline cached chapters up to 250 chapters, rolling user
 * safety snapshots, and large custom Bible imports) off the 5 MB synchronous LocalStorage
 * quota so user notes, bookmarks, highlights, and reading progress never suffer quota loss.
 *
 * Gracefully degrades to a no-op / null return in SSR or restricted environments.
 */

const DB_NAME = "verseflow_offline_db";
const DB_VERSION = 1;

export const IDB_STORES = {
  CHAPTERS: "chapters",
  SNAPSHOTS: "userSnapshots",
  META: "meta",
};

let dbPromise = null;

export function supportsIndexedDb() {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDatabase() {
  if (!supportsIndexedDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORES.CHAPTERS)) {
          const chStore = db.createObjectStore(IDB_STORES.CHAPTERS, { keyPath: "cacheKey" });
          chStore.createIndex("lastAccessedAt", "lastAccessedAt", { unique: false });
          chStore.createIndex("translationId", "translationId", { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.SNAPSHOTS)) {
          const snapStore = db.createObjectStore(IDB_STORES.SNAPSHOTS, { keyPath: "id" });
          snapStore.createIndex("createdAt", "createdAt", { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.META)) {
          db.createObjectStore(IDB_STORES.META, { keyPath: "key" });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function runTx(storeName, mode, operation) {
  return openDatabase().then((db) => {
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = operation(store);

        tx.oncomplete = () => resolve(req?.result ?? true);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  });
}

export async function idbGetRecord(storeName, key) {
  return openDatabase().then((db) => {
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  });
}

export async function idbGetAllRecords(storeName) {
  return openDatabase().then((db) => {
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  });
}

export async function idbPutRecord(storeName, record) {
  return runTx(storeName, "readwrite", (store) => store.put(record));
}

export async function idbDeleteRecord(storeName, key) {
  return runTx(storeName, "readwrite", (store) => store.delete(key));
}

export async function idbClearStore(storeName) {
  return runTx(storeName, "readwrite", (store) => store.clear());
}

/**
 * Enforce bounded LRU cache count & TTL inside the chapters IndexedDB store.
 */
export async function pruneIndexedDbChapters({
  maxEntries = 250,
  ttlMs = 30 * 24 * 60 * 60 * 1000,
} = {}) {
  const all = await idbGetAllRecords(IDB_STORES.CHAPTERS);
  if (!all || all.length === 0) return { removed: 0, remaining: 0 };

  const now = Date.now();
  const expired = [];
  const valid = [];

  for (const item of all) {
    const cachedAt = item.cachedAt || item.lastAccessedAt || 0;
    if (ttlMs !== Infinity && now - cachedAt > ttlMs) {
      expired.push(item.cacheKey);
    } else {
      valid.push(item);
    }
  }

  let toDelete = [...expired];
  if (valid.length > maxEntries) {
    valid.sort((a, b) => (a.lastAccessedAt || 0) - (b.lastAccessedAt || 0));
    const excess = valid.slice(0, valid.length - maxEntries).map((x) => x.cacheKey);
    toDelete = [...toDelete, ...excess];
  }

  if (toDelete.length > 0) {
    await openDatabase().then((db) => {
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORES.CHAPTERS, "readwrite");
          const store = tx.objectStore(IDB_STORES.CHAPTERS);
          for (const key of toDelete) store.delete(key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    });
  }

  return {
    removed: toDelete.length,
    remaining: Math.max(0, all.length - toDelete.length),
  };
}
