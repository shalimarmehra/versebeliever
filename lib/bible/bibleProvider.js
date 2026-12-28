import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { SAMPLE_BIBLE_CHAPTERS, SAMPLE_DATASET_META } from "@/data/sampleBibleData";
import { SAMPLE_HINDI_CHAPTERS } from "@/data/sampleHindiData";
import { STORAGE_KEYS, readStorage, removeStorage, writeStorage } from "@/lib/storage/localStorage";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  VERIFIED_TRANSLATIONS,
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import {
  formatVerseReference,
  makeCanonicalVerseId,
  makeVerseKey,
  normalizeScriptureCoordinate,
  parseScriptureReference,
  parseSearchQuery,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";
import {
  clearClientPersistentChapters,
  clientBibleCaches,
  getOfflineChapterCacheReport,
  readClientPersistentChapter,
  readOfflineChapterFromStore,
  writeOfflineChapterToStore,
} from "@/lib/bible/bibleCache";
import {
  buildSearchIndex,
  buildQueryMatcher,
  evaluateSearchCandidate,
  searchIndexedCorpus,
} from "@/lib/bible/bibleSearch";
import { getHindiBookName } from "@/data/hindiBookNames";
import { devanagariToHinglish } from "@/lib/bible/hinglishSearch";

/**
 * Centralized Client Bible Data Gateway
 *
 * Components read Scripture strictly through this gateway (never calling external APIs directly).
 * Supports:
 * 1. User-imported custom JSON datasets (LocalStorage)
 * 2. Centralized Next.js Bible API (/api/bible/* -> local complete ENGWEBP dataset + Free Use Bible API)
 * 3. Multi-layer client memory + persistent LRU chapter cache
 * 4. Offline bundled WEB sample fallback
 */

let searchIndexCache = null;

export function invalidateSearchIndex() {
  searchIndexCache = null;
}

export function clearBibleClientCache() {
  clearClientPersistentChapters();
  invalidateSearchIndex();
}

export async function getOfflineCacheStats() {
  return getOfflineChapterCacheReport();
}

export function getCustomDataset() {
  return readStorage(STORAGE_KEYS.CUSTOM_DATASET, null);
}

export function saveCustomDataset(dataset) {
  if (!dataset || typeof dataset !== "object") {
    return { ok: false, error: "Dataset must be a JSON object." };
  }
  const chapters = dataset.chapters || dataset;
  if (!chapters || typeof chapters !== "object" || Array.isArray(chapters)) {
    return { ok: false, error: "Invalid dataset structure. Expected book -> chapter -> verses map." };
  }
  const ok = writeStorage(STORAGE_KEYS.CUSTOM_DATASET, {
    meta: dataset.meta || {
      name: "Imported Local Dataset",
      translation: dataset.translation || "CUSTOM",
      importedAt: new Date().toISOString(),
    },
    chapters,
  });
  invalidateSearchIndex();
  return ok
    ? { ok: true }
    : { ok: false, error: "Could not save dataset to LocalStorage (storage quota may be full)." };
}

export function clearCustomDataset() {
  invalidateSearchIndex();
  return removeStorage(STORAGE_KEYS.CUSTOM_DATASET);
}

export function getSampleCoverage() {
  const booksWithChapters = [];
  for (const book of BIBLE_BOOKS) {
    const chMap = SAMPLE_BIBLE_CHAPTERS[book.id];
    if (chMap) {
      const chapterNums = Object.keys(chMap)
        .map(Number)
        .sort((a, b) => a - b);
      if (chapterNums.length > 0) {
        booksWithChapters.push({
          ...book,
          availableChapters: chapterNums,
        });
      }
    }
  }
  return {
    meta: {
      ...SAMPLE_DATASET_META,
      translationId: DEFAULT_TRANSLATION_ID,
      fullCanonTranslationName: "World English Bible (Complete Local + Free Use API)",
    },
    books: booksWithChapters,
  };
}

export function isChapterInSample(bookId, chapter) {
  const book = resolveCanonicalBook(bookId);
  if (!book) return false;
  return Boolean(SAMPLE_BIBLE_CHAPTERS?.[book.id]?.[Number(chapter)]);
}

export function getAvailableChaptersForBook(bookId, options = {}) {
  const book = resolveCanonicalBook(bookId);
  if (!book) return [];

  const sourceMode =
    options.sourceMode ||
    (options.onlineSourceEnabled === false ? "sample" : "auto");

  if (sourceMode !== "sample") {
    return Array.from({ length: book.chapters }, (_, i) => i + 1);
  }

  const custom = getCustomDataset();
  const customBook = custom?.chapters?.[book.id] || custom?.chapters?.[book.apiId];
  const sampleMap =
    options.translation === HINDI_TRANSLATION_ID ? SAMPLE_HINDI_CHAPTERS : SAMPLE_BIBLE_CHAPTERS;
  const sampleBook = sampleMap?.[book.id];

  const nums = new Set([
    ...(sampleBook ? Object.keys(sampleBook).map(Number) : []),
    ...(customBook ? Object.keys(customBook).map(Number) : []),
  ]);
  return Array.from(nums).sort((a, b) => a - b);
}

function normalizeVerseRecord(
  book,
  chapter,
  rawVerse,
  translationId = DEFAULT_TRANSLATION_ID,
  translationAbbr = "WEB",
  source = "sample"
) {
  const verseNum = Number(rawVerse.verse);
  return {
    key: makeVerseKey({
      translation: translationId,
      bookId: book.id,
      chapter: Number(chapter),
      verse: verseNum,
    }),
    canonicalKey: makeCanonicalVerseId({
      bookId: book.id,
      chapter: Number(chapter),
      verse: verseNum,
    }),
    translationId,
    translation: translationAbbr,
    source,
    bookId: book.id,
    apiBookId: book.apiId,
    bookName: book.name,
    bookShortName: book.shortName,
    bookOrder: book.order,
    testament: book.testament,
    chapter: Number(chapter),
    verse: verseNum,
    text: String(rawVerse.text || "").trim(),
    wordsOfJesus: Boolean(rawVerse.wordsOfJesus),
    footnotes: Array.isArray(rawVerse.footnotes) ? rawVerse.footnotes : [],
    reference: formatVerseReference({
      bookId: book.id,
      bookName: book.name,
      chapter: Number(chapter),
      verse: verseNum,
    }),
  };
}

function normalizeClientApiChapter(payload, book) {
  const resolvedBook = book || resolveCanonicalBook(payload?.slugId || payload?.bookId);
  if (!resolvedBook) return null;

  const txId =
    payload.translationId ||
    resolveTranslationId(payload.translation, { fallbackToDefault: true });
  const txAbbr =
    payload.translationAbbreviation ||
    payload.translation ||
    getTranslationMeta(txId)?.abbreviation ||
    txId;

  return {
    book: resolvedBook,
    bookId: resolvedBook.id,
    apiBookId: resolvedBook.apiId,
    chapter: Number(payload.chapter),
    translationId: txId,
    translationName: payload.translationName || getTranslationMeta(txId)?.name || txAbbr,
    translation: txAbbr,
    license: payload.license || "Public Domain",
    licenseUrl: payload.licenseUrl || null,
    subtitle: payload.subtitle || null,
    previousChapter: payload.previousChapter || null,
    nextChapter: payload.nextChapter || null,
    source: payload.source || "api",
    verses: (payload.verses || []).map((v) =>
      normalizeVerseRecord(
        resolvedBook,
        payload.chapter,
        v,
        txId,
        txAbbr,
        payload.source || "api"
      )
    ),
  };
}

/**
 * Synchronous chapter lookup across:
 * 1. User-imported custom JSON dataset
 * 2. Client memory cache + persistent browser LRU cache
 * 3. Bundled sample fallback (when requested translation is ENGWEBP/WEB)
 */
export function getLocalChapter(
  bookId,
  chapter,
  translation = DEFAULT_TRANSLATION_ID,
  options = {}
) {
  const book = resolveCanonicalBook(bookId);
  const chNum = Number(chapter);
  if (!book || Number.isNaN(chNum) || chNum < 1 || chNum > book.chapters) {
    return null;
  }

  const resolvedTx = resolveTranslationId(translation);
  const txMeta = resolvedTx ? getTranslationMeta(resolvedTx) : null;
  const txKey = resolvedTx || String(translation || DEFAULT_TRANSLATION_ID);
  const txAbbr = txMeta?.abbreviation || txKey;

  if (!options.skipCustom) {
    const custom = getCustomDataset();
    const customBook = custom?.chapters?.[book.id] || custom?.chapters?.[book.apiId];
    const customVerses = customBook?.[chNum] || customBook?.[String(chNum)];
    if (Array.isArray(customVerses) && customVerses.length > 0) {
      const customTx = custom?.meta?.translation || txAbbr;
      return {
        book,
        bookId: book.id,
        apiBookId: book.apiId,
        chapter: chNum,
        translationId: customTx,
        translationName: custom?.meta?.name || "Imported Local Dataset",
        translation: customTx,
        source: "custom",
        verses: customVerses.map((v) =>
          normalizeVerseRecord(book, chNum, v, customTx, customTx, "custom")
        ),
      };
    }
  }

  if (!options.skipClientCache) {
    const memKey = `chapter:${txKey}:${book.id}:${chNum}`;
    const memHit = clientBibleCaches.chapters.get(memKey);
    if (memHit) return memHit;

    const diskHit = readClientPersistentChapter(memKey);
    if (diskHit) {
      clientBibleCaches.chapters.set(memKey, diskHit);
      return diskHit;
    }
  }

  if (
    !options.skipSample &&
    (txKey === DEFAULT_TRANSLATION_ID || txKey === HINDI_TRANSLATION_ID)
  ) {
    const isHindi = txKey === HINDI_TRANSLATION_ID;
    const sampleVerses = isHindi
      ? SAMPLE_HINDI_CHAPTERS?.[book.id]?.[chNum]
      : SAMPLE_BIBLE_CHAPTERS?.[book.id]?.[chNum];
    if (Array.isArray(sampleVerses) && sampleVerses.length > 0) {
      const hindiRedLetterVerses =
        !isHindi && Array.isArray(SAMPLE_HINDI_CHAPTERS?.[book.id]?.[chNum])
          ? new Set(
              SAMPLE_HINDI_CHAPTERS[book.id][chNum]
                .filter((hv) => hv.wordsOfJesus)
                .map((hv) => Number(hv.verse))
            )
          : null;
      return {
        book,
        bookId: book.id,
        apiBookId: book.apiId,
        chapter: chNum,
        translationId: txKey,
        translationName: isHindi
          ? "इंडियन रिवाइज्ड वर्जन (हिन्दी)"
          : "World English Bible",
        translation: isHindi ? "IRV" : "WEB",
        license: isHindi ? "CC BY-SA 4.0" : "Public Domain",
        source: "sample",
        verses: sampleVerses.map((v) =>
          normalizeVerseRecord(
            book,
            chNum,
            hindiRedLetterVerses?.has(Number(v.verse))
              ? { ...v, wordsOfJesus: true }
              : v,
            txKey,
            isHindi ? "IRV" : "WEB",
            "sample"
          )
        ),
      };
    }
  }

  return null;
}

function isBrowserOnline() {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine !== false;
}

async function fetchChapterApiWithRetry(url, { signal, retries = 1 } = {}) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (signal?.aborted) {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    try {
      const response = await fetch(url, { signal });
      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.ok) {
        return payload;
      }

      const err = new Error(
        payload?.error || `Failed to load chapter (${response.status}).`
      );
      err.code = payload?.code || "API_UNAVAILABLE";
      err.status = response.status;

      // Never retry deterministic 400/404 validation errors
      if (response.status >= 400 && response.status < 500) {
        throw err;
      }
      lastErr = err;
    } catch (err) {
      if (err?.name === "AbortError" || (err?.status >= 400 && err?.status < 500)) {
        throw err;
      }
      lastErr = err;
    }

    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 320 * (attempt + 1)));
    }
  }
  throw lastErr || new Error("Unable to reach Bible data service.");
}

/**
 * Load a normalized chapter through the centralized Bible service API with multi-layer
 * memory + IndexedDB offline caching, automatic retry, and stale-while-offline recovery.
 */
export async function loadChapter(bookId, chapter, options = {}) {
  const {
    translation = DEFAULT_TRANSLATION_ID,
    sourceMode,
    onlineSourceEnabled,
    bypassCache = false,
    signal,
  } = options;

  const requestedTx = translation || DEFAULT_TRANSLATION_ID;
  const resolvedTxId = resolveTranslationId(requestedTx);
  const txMeta = resolvedTxId ? getTranslationMeta(resolvedTxId) : null;

  if (!txMeta) {
    return {
      status: "error",
      code: "INVALID_TRANSLATION",
      book: resolveCanonicalBook(bookId) || null,
      chapter: Number(chapter),
      translationId: requestedTx,
      verses: [],
      error: `Translation "${requestedTx}" is not available or verified.`,
    };
  }

  const book = resolveCanonicalBook(bookId);
  const chNum = Number(chapter);

  if (!book) {
    return {
      status: "error",
      code: "INVALID_BOOK",
      book: null,
      chapter: chNum,
      translationId: txMeta.id,
      translation: txMeta.abbreviation,
      verses: [],
      error: `Bible book "${bookId}" was not recognized.`,
    };
  }

  if (Number.isNaN(chNum) || chNum < 1 || chNum > book.chapters) {
    return {
      status: "error",
      code: "MISSING_CHAPTER",
      book,
      chapter: chNum,
      translationId: txMeta.id,
      translation: txMeta.abbreviation,
      verses: [],
      error: `${book.name} has ${book.chapters} chapters; chapter ${chapter} is outside canonical range.`,
    };
  }

  const effectiveSource =
    sourceMode || (onlineSourceEnabled === false ? "local" : "auto");

  // 1. User custom JSON dataset (in auto/local mode)
  if (effectiveSource !== "api") {
    const customHit = getLocalChapter(book.id, chNum, txMeta.id, {
      skipClientCache: true,
      skipSample: true,
    });
    if (customHit) {
      return { status: "ok", ...customHit };
    }
  }

  const cacheKey = `chapter:${txMeta.id}:${book.id}:${chNum}`;

  // 2. Client L1 Memory + L2 IndexedDB Offline Chapter Cache
  if (!bypassCache && effectiveSource !== "api") {
    const memHit = clientBibleCaches.chapters.get(cacheKey);
    if (memHit) {
      return { status: "ok", cached: true, ...memHit };
    }
    const idbHit = await readOfflineChapterFromStore(cacheKey);
    if (idbHit) {
      clientBibleCaches.chapters.set(cacheKey, idbHit);
      return { status: "ok", cached: true, ...idbHit };
    }
  }

  // 3. Fast offline exit if browser reports disconnected before attempting fetch
  if (!isBrowserOnline()) {
    const offlineCached = await readOfflineChapterFromStore(cacheKey, {
      allowExpired: true,
    });
    if (offlineCached) {
      clientBibleCaches.chapters.set(cacheKey, offlineCached);
      return {
        status: "ok",
        cached: true,
        offlineFallback: true,
        ...offlineCached,
      };
    }

    if (txMeta.id === DEFAULT_TRANSLATION_ID || txMeta.id === HINDI_TRANSLATION_ID) {
      const sampleFallback = getLocalChapter(book.id, chNum, txMeta.id, {
        skipCustom: true,
        skipClientCache: true,
      });
      if (sampleFallback) {
        return {
          status: "ok",
          offlineFallback: true,
          ...sampleFallback,
        };
      }
    }

    return {
      status: "error",
      code: "OFFLINE_ONLY",
      offline: true,
      book,
      chapter: chNum,
      translationId: txMeta.id,
      translation: txMeta.abbreviation,
      verses: [],
      availableInBook: getAvailableChaptersForBook(book.id, { sourceMode: "sample" }),
      error: `You appear to be offline and ${book.name} ${chNum} (${txMeta.abbreviation}) is not saved in your offline cache yet.`,
    };
  }

  // 4. Centralized Server Bible Service API (/api/bible/chapter) with transient retry
  try {
    const apiCacheKey = `api:${effectiveSource}:${txMeta.id}:${book.id}:${chNum}`;
    const { value: normalized, cached } = await clientBibleCaches.chapters.coalesce(
      apiCacheKey,
      async () => {
        const params = new URLSearchParams({
          book: book.id,
          chapter: String(chNum),
          translation: txMeta.id,
          source: effectiveSource,
        });
        const payload = await fetchChapterApiWithRetry(
          `/api/bible/chapter?${params.toString()}`,
          { signal, retries: 1 }
        );

        const ch = normalizeClientApiChapter(payload, book);
        if (!ch || ch.verses.length === 0) {
          const err = new Error("Chapter returned no verses.");
          err.code = "MISSING_CHAPTER";
          throw err;
        }
        return ch;
      }
    );

    clientBibleCaches.chapters.set(cacheKey, normalized);
    writeOfflineChapterToStore(cacheKey, normalized).catch(() => {});
    invalidateSearchIndex();

    return {
      status: "ok",
      cached: Boolean(cached),
      ...normalized,
    };
  } catch (err) {
    // 5. Stale-while-offline recovery from IndexedDB or bundled sample for ENGWEBP
    const offlineCached = await readOfflineChapterFromStore(cacheKey, {
      allowExpired: true,
    });
    if (offlineCached) {
      clientBibleCaches.chapters.set(cacheKey, offlineCached);
      return {
        status: "ok",
        cached: true,
        offlineFallback: true,
        ...offlineCached,
      };
    }

    if (
      effectiveSource !== "api" &&
      (txMeta.id === DEFAULT_TRANSLATION_ID || txMeta.id === HINDI_TRANSLATION_ID)
    ) {
      const sampleFallback = getLocalChapter(book.id, chNum, txMeta.id, {
        skipCustom: true,
        skipClientCache: true,
      });
      if (sampleFallback) {
        return {
          status: "ok",
          offlineFallback: true,
          ...sampleFallback,
        };
      }
    }

    return {
      status: "error",
      code: err?.code || "API_UNAVAILABLE",
      offline: !isBrowserOnline(),
      book,
      chapter: chNum,
      translationId: txMeta.id,
      translation: txMeta.abbreviation,
      verses: [],
      availableInBook: getAvailableChaptersForBook(book.id, { sourceMode: "sample" }),
      error: err?.message || "Bible Scripture service is currently unavailable.",
    };
  }
}

/**
 * Quietly prefetch an adjacent chapter without surfacing errors or duplicate fetches.
 */
export function prefetchChapter(bookId, chapter, options = {}) {
  const book = resolveCanonicalBook(bookId);
  const chNum = Number(chapter);
  if (!book || Number.isNaN(chNum) || chNum < 1 || chNum > book.chapters) return;
  loadChapter(book.id, chNum, options).catch(() => {});
}

export async function fetchTranslations({ includeRemote = false, sourceMode = "auto" } = {}) {
  const key = `tx:${includeRemote}:${sourceMode}`;
  const cached = clientBibleCaches.translations.get(key);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      source: sourceMode,
      ...(includeRemote ? { refresh: "1" } : {}),
    });
    const res = await fetch(`/api/bible/translations?${params.toString()}`);
    const payload = await res.json();
    if (res.ok && payload?.ok && Array.isArray(payload.translations)) {
      clientBibleCaches.translations.set(key, payload.translations);
      return payload.translations;
    }
  } catch {
    // Offline fallback to verified static catalog
  }
  return VERIFIED_TRANSLATIONS;
}

export async function fetchBooks(
  translationId = DEFAULT_TRANSLATION_ID,
  { sourceMode = "auto" } = {}
) {
  const txId = resolveTranslationId(translationId, { fallbackToDefault: true });
  const key = `books:${txId}:${sourceMode}`;
  const cached = clientBibleCaches.books.get(key);
  if (cached) return cached;

  try {
    const params = new URLSearchParams({
      translation: txId,
      source: sourceMode,
    });
    const res = await fetch(`/api/bible/books?${params.toString()}`);
    const payload = await res.json();
    if (res.ok && payload?.ok && Array.isArray(payload.books)) {
      clientBibleCaches.books.set(key, payload.books);
      return payload.books;
    }
  } catch {
    // Fallback to static canonical book catalog
  }
  return BIBLE_BOOKS;
}

export function getAdjacentChapterTarget(bookId, chapter, direction = "next", options = {}) {
  const book = resolveCanonicalBook(bookId);
  if (!book) return null;
  const chNum = Number(chapter);

  let targetBook = book;
  let targetChapter = chNum + (direction === "next" ? 1 : -1);

  if (targetChapter < 1) {
    const prevBook = BIBLE_BOOKS.find((b) => b.order === book.order - 1);
    if (!prevBook) return null;
    targetBook = prevBook;
    targetChapter = prevBook.chapters;
  } else if (targetChapter > book.chapters) {
    const nextBook = BIBLE_BOOKS.find((b) => b.order === book.order + 1);
    if (!nextBook) return null;
    targetBook = nextBook;
    targetChapter = 1;
  }

  const txId = resolveTranslationId(options.translation || DEFAULT_TRANSLATION_ID, {
    fallbackToDefault: true,
  });
  const localAvailable = Boolean(getLocalChapter(targetBook.id, targetChapter, txId));
  const fullServerAvailable = txId === DEFAULT_TRANSLATION_ID || options.sourceMode !== "local";
  const canLoad =
    localAvailable ||
    fullServerAvailable ||
    options.onlineSourceEnabled !== false;

  return {
    book: targetBook,
    bookId: targetBook.id,
    apiBookId: targetBook.apiId,
    chapter: targetChapter,
    localAvailable,
    canLoad,
  };
}

export function getNextAvailableSampleChapter(bookId, chapter, direction = "next") {
  const currentBook = resolveCanonicalBook(bookId);
  if (!currentBook) return null;

  const flat = [];
  for (const book of BIBLE_BOOKS) {
    const chMap = SAMPLE_BIBLE_CHAPTERS[book.id];
    if (!chMap) continue;
    const nums = Object.keys(chMap)
      .map(Number)
      .sort((a, b) => a - b);
    for (const ch of nums) {
      flat.push({ book, bookId: book.id, chapter: ch });
    }
  }

  if (flat.length === 0) return null;
  const currentScore = currentBook.order * 1000 + Number(chapter);

  if (direction === "next") {
    return flat.find((item) => item.book.order * 1000 + item.chapter > currentScore) || flat[0];
  }
  const earlier = flat.filter((item) => item.book.order * 1000 + item.chapter < currentScore);
  return earlier.length > 0 ? earlier[earlier.length - 1] : flat[flat.length - 1];
}

export function getVerseFromDataset(
  bookId,
  chapter,
  verseNumber,
  translation = DEFAULT_TRANSLATION_ID
) {
  const local = getLocalChapter(bookId, chapter, translation);
  if (!local) return null;
  return local.verses.find((v) => v.verse === Number(verseNumber)) || null;
}

function buildPassageResult(chData, startVerse, endVerse) {
  const start = Number(startVerse) || 1;
  const end = Number(endVerse) || start;
  const matching = chData.verses.filter((v) => v.verse >= start && v.verse <= end);
  if (matching.length === 0) return null;
  return {
    book: chData.book,
    bookId: chData.book.id,
    apiBookId: chData.book.apiId,
    chapter: chData.chapter,
    translationId: chData.translationId || DEFAULT_TRANSLATION_ID,
    translation: chData.translation,
    verse: start,
    endVerse: end,
    verses: matching,
    text: matching.map((v) => v.text).join(" "),
    reference: formatVerseReference({
      bookId: chData.book.id,
      bookName: chData.book.name,
      chapter: chData.chapter,
      verse: start,
      endVerse: end !== start ? end : undefined,
    }),
  };
}

export function getPassageFromDataset(
  { bookId, chapter, verse, endVerse },
  translation = DEFAULT_TRANSLATION_ID,
  options = {}
) {
  const local = getLocalChapter(bookId, chapter, translation, options);
  if (!local) return null;
  return buildPassageResult(local, verse, endVerse);
}

/**
 * Async passage loader for Daily Verse, Discover, Moments, and Search previews
 * across any translation and any canonical chapter.
 */
export async function loadPassage(referenceOrCoord, options = {}) {
  const coord = normalizeScriptureCoordinate(referenceOrCoord);
  if (!coord.ok) {
    return { status: "error", code: coord.code, error: coord.error };
  }
  const ch = await loadChapter(coord.book.id, coord.chapter, options);
  if (ch.status !== "ok") return ch;

  const start = coord.verse || 1;
  const end = coord.endVerse || (coord.verse ? start : ch.verses.length);
  const built = buildPassageResult(ch, start, end);
  if (!built) {
    return {
      status: "error",
      code: "INVALID_REFERENCE",
      error: `Requested verses not found in ${ch.book.name} ${ch.chapter}.`,
    };
  }
  return { status: "ok", ...built };
}

function getClientSearchCorpus(translation = DEFAULT_TRANSLATION_ID) {
  const txId = resolveTranslationId(translation, { fallbackToDefault: true });
  const custom = getCustomDataset();
  const sig = [
    txId,
    clientBibleCaches.chapters.size,
    custom?.meta?.importedAt || "",
    Object.keys(custom?.chapters || {}).length,
  ].join(":");

  if (searchIndexCache && searchIndexCache.signature === sig) {
    return searchIndexCache.entries;
  }

  const chapterMap = new Map();

  // Add sample chapters first
  for (const book of BIBLE_BOOKS) {
    const sampleBook = SAMPLE_BIBLE_CHAPTERS[book.id] || {};
    const customBook = custom?.chapters?.[book.id] || custom?.chapters?.[book.apiId] || {};
    const chKeys = new Set([...Object.keys(sampleBook), ...Object.keys(customBook)]);
    for (const k of chKeys) {
      const ch = getLocalChapter(book.id, Number(k), txId);
      if (ch) chapterMap.set(`${ch.book.id}:${ch.chapter}`, ch);
    }
  }

  // Merge any additional cached chapters from memory cache
  for (const entry of clientBibleCaches.chapters.store.values()) {
    const ch = entry?.value;
    if (ch?.book?.id && ch.verses?.length > 0 && (!ch.translationId || ch.translationId === txId)) {
      chapterMap.set(`${ch.book.id}:${ch.chapter}`, ch);
    }
  }

  const entries = buildSearchIndex(chapterMap.values());
  searchIndexCache = { signature: sig, entries };
  return entries;
}

/**
 * Instant synchronous search over locally available/cached chapters + bookmarks + notes.
 */
export function searchScripture(rawQuery, options = {}) {
  const query = String(rawQuery || "").trim();
  const {
    translation = DEFAULT_TRANSLATION_ID,
    bookFilter = "all",
    testament = "all",
    wordsOfJesusOnly = false,
    matchMode = "all",
    scope = "all",
    bookmarks = [],
    notes = [],
    limit = 40,
  } = options;

  if (!query) {
    return {
      referenceMatch: null,
      bookMatches: [],
      verseMatches: [],
      bookmarkMatches: [],
      noteMatches: [],
      isHinglishDetected: false,
      matchedConcepts: [],
      expandedHighlightTerms: [],
    };
  }

  const txId = resolveTranslationId(translation, { fallbackToDefault: true });

  const parsedRef = parseScriptureReference(query);
  let referenceMatch = null;
  if (parsedRef && !parsedRef.outOfRangeChapter) {
    const chData = getLocalChapter(parsedRef.book.id, parsedRef.chapter, txId);
    const targetVerse =
      parsedRef.verse && chData
        ? chData.verses.find((v) => v.verse === parsedRef.verse)
        : chData?.verses?.[0];
    referenceMatch = {
      book: parsedRef.book,
      chapter: parsedRef.chapter,
      verse: parsedRef.verse || 1,
      endVerse: parsedRef.endVerse || null,
      inSample: Boolean(chData),
      translationId: txId,
      translation: getTranslationMeta(txId)?.abbreviation || "WEB",
      previewText: targetVerse?.text || null,
      reference: formatVerseReference({
        bookId: parsedRef.book.id,
        bookName: parsedRef.book.name,
        chapter: parsedRef.chapter,
        verse: parsedRef.verse || undefined,
        endVerse: parsedRef.endVerse || undefined,
      }),
    };
  }

  const corpusRes =
    scope === "all" || scope === "scripture"
      ? searchIndexedCorpus(getClientSearchCorpus(txId), query, {
          bookFilter,
          testament,
          wordsOfJesusOnly,
          matchMode,
          limit,
        })
      : {
          bookMatches: [],
          verseMatches: [],
          isHinglishDetected: false,
          matchedConcepts: [],
          expandedHighlightTerms: [],
        };

  const matcher = buildQueryMatcher(query, matchMode);
  const { parsedTokens, hinglishMeta } = matcher;

  const bookmarkMatches =
    (scope === "all" || scope === "bookmarks") &&
    (parsedTokens.phrases.length > 0 || parsedTokens.terms.length > 0)
      ? bookmarks.filter((b) => {
          if (bookFilter !== "all" && b.bookId !== bookFilter) return false;
          const bBook = resolveCanonicalBook(b.bookId);
          if (testament !== "all" && bBook?.testament !== testament) return false;
          if (wordsOfJesusOnly && !b.wordsOfJesus) return false;
          const hiBook = getHindiBookName(b.bookId)?.name || "";
          const haystack = `${b.reference} ${b.text} ${(b.labels || []).join(" ")}`.toLowerCase();
          return (
            evaluateSearchCandidate(
              {
                textLower: haystack,
                hindiLower: hiBook.toLowerCase(),
                hinglishLower: devanagariToHinglish(hiBook),
                refLower: `${b.reference} ${hiBook}`.toLowerCase(),
              },
              matcher
            ) > 0
          );
        })
      : [];

  const noteMatches =
    (scope === "all" || scope === "notes") &&
    (parsedTokens.phrases.length > 0 || parsedTokens.terms.length > 0)
      ? notes.filter((n) => {
          if (bookFilter !== "all" && n.bookId !== bookFilter) return false;
          const nBook = resolveCanonicalBook(n.bookId);
          if (testament !== "all" && nBook?.testament !== testament) return false;
          const hiBook = getHindiBookName(n.bookId)?.name || "";
          const haystack = `${n.reference} ${n.title || ""} ${n.content} ${(n.tags || []).join(" ")}`.toLowerCase();
          return (
            evaluateSearchCandidate(
              {
                textLower: haystack,
                hindiLower: hiBook.toLowerCase(),
                hinglishLower: devanagariToHinglish(hiBook),
                refLower: `${n.reference} ${hiBook}`.toLowerCase(),
              },
              matcher
            ) > 0
          );
        })
      : [];

  return {
    referenceMatch,
    bookMatches: corpusRes.bookMatches,
    verseMatches: corpusRes.verseMatches,
    bookmarkMatches,
    noteMatches,
    isHinglishDetected: corpusRes.isHinglishDetected || hinglishMeta.isHinglishDetected,
    matchedConcepts:
      corpusRes.matchedConcepts?.length > 0
        ? corpusRes.matchedConcepts
        : hinglishMeta.matchedConcepts,
    expandedHighlightTerms:
      corpusRes.expandedHighlightTerms?.length > 0
        ? corpusRes.expandedHighlightTerms
        : hinglishMeta.allHighlightTerms,
  };
}

/**
 * Full-Bible server-backed search (searches all 31,103 indexed verses + Hindi/Hinglish without bulk downloads).
 */
export async function searchBibleRemote(rawQuery, options = {}) {
  const query = String(rawQuery || "").trim();
  const {
    translation = DEFAULT_TRANSLATION_ID,
    bookFilter = "all",
    testament = "all",
    wordsOfJesusOnly = false,
    matchMode = "all",
    limit = 40,
    sourceMode = "auto",
    signal,
  } = options;

  if (!query) {
    return {
      ok: true,
      referenceMatch: null,
      bookMatches: [],
      verseMatches: [],
      totalMatched: 0,
      isHinglishDetected: false,
      matchedConcepts: [],
      expandedHighlightTerms: [],
    };
  }

  const txId = resolveTranslationId(translation, { fallbackToDefault: true });
  const cacheKey = `search:${txId}:${sourceMode}:${bookFilter}:${testament}:${
    wordsOfJesusOnly ? 1 : 0
  }:${matchMode}:${limit}:${query.toLowerCase()}`;
  const cached = clientBibleCaches.search.get(cacheKey);
  if (cached) return { ok: true, cached: true, ...cached };

  try {
    const params = new URLSearchParams({
      q: query,
      translation: txId,
      book: bookFilter,
      testament,
      jesusOnly: wordsOfJesusOnly ? "1" : "0",
      mode: matchMode,
      limit: String(limit),
      source: sourceMode,
    });
    const res = await fetch(`/api/bible/search?${params.toString()}`, { signal });
    const payload = await res.json();
    if (!res.ok || !payload?.ok) {
      return {
        ok: false,
        code: payload?.code || "API_UNAVAILABLE",
        error: payload?.error || "Search failed.",
      };
    }

    const result = {
      referenceMatch: payload.referenceMatch || null,
      bookMatches: payload.bookMatches || [],
      verseMatches: payload.verseMatches || [],
      totalMatched: payload.totalMatched || 0,
      isHinglishDetected: Boolean(payload.isHinglishDetected),
      matchedConcepts: Array.isArray(payload.matchedConcepts) ? payload.matchedConcepts : [],
      expandedHighlightTerms: Array.isArray(payload.expandedHighlightTerms)
        ? payload.expandedHighlightTerms
        : [],
      translationId: payload.translationId,
      translationAbbreviation: payload.translationAbbreviation,
      indexedFromTranslationId: payload.indexedFromTranslationId,
    };
    clientBibleCaches.search.set(cacheKey, result);
    return { ok: true, ...result };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { ok: false, aborted: true };
    }
    return {
      ok: false,
      code: "API_UNAVAILABLE",
      error: err?.message || "Unable to complete full-Bible search.",
    };
  }
}
