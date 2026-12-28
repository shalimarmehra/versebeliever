import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { SAMPLE_HINDI_CHAPTERS } from "@/data/sampleHindiData";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  VERIFIED_TRANSLATIONS,
  getTranslationMeta,
  isPublicDomainTranslation,
  normalizeRemoteTranslationRecord,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import {
  formatVerseReference,
  makeCanonicalVerseId,
  makeVerseKey,
  normalizeScriptureCoordinate,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";
import { serverBibleCaches } from "@/lib/bible/bibleCache";
import { buildSearchIndex, searchIndexedCorpus } from "@/lib/bible/bibleSearch";

/**
 * Centralized Server-Side Bible Data Service
 *
 * Integrates:
 * 1. Complete verified local Public Domain dataset (`ENGWEBP` — World English Bible, 66 books / 31,103 verses)
 * 2. Free Use Bible API (`https://bible.helloao.org`) with request validation, caching, and normalization
 *
 * Never import or execute directly from client components — expose via `/api/bible/*` Route Handlers.
 */

const REMOTE_API_BASE = (
  process.env.BIBLE_API_BASE_URL || "https://bible.helloao.org"
).replace(/\/+$/, "");

const REMOTE_TIMEOUT_MS = 10000;
const LOCAL_ENGWEBP_PATH = path.join(process.cwd(), "data", "bibles", "engwebp.json.gz");

let localDatasetCache = null;
const corpusIndexByTranslation = new Map();

export class BibleServiceError extends Error {
  constructor(code, message, status = 400, details = null) {
    super(message);
    this.name = "BibleServiceError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function assertServerRuntime() {
  if (typeof window !== "undefined") {
    throw new Error("bibleService must run on the server only.");
  }
}

/**
 * Fetch helper with Next.js cache compatibility, timeout, and structured error wrapping.
 */
async function fetchRemoteJson(apiPath, { revalidate = 86400 } = {}) {
  const url = `${REMOTE_API_BASE}${apiPath.startsWith("/") ? apiPath : `/${apiPath}`}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS);

  try {
    const init = {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      next: { revalidate },
    };
    const response = await fetch(url, init);
    if (response.status === 404) {
      throw new BibleServiceError("NOT_FOUND", `Resource not found at ${apiPath}.`, 404);
    }
    if (!response.ok) {
      throw new BibleServiceError(
        "API_UNAVAILABLE",
        `Bible API responded with status ${response.status}.`,
        502
      );
    }
    return await response.json();
  } catch (err) {
    if (err instanceof BibleServiceError) throw err;
    const reason =
      err?.name === "AbortError"
        ? "Bible API request timed out."
        : err?.message || "Unable to reach the Bible API.";
    throw new BibleServiceError("API_UNAVAILABLE", reason, 503);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Load and keep the complete local World English Bible (ENGWEBP) dataset in memory.
 */
function getLocalEngwebpStore() {
  assertServerRuntime();
  if (localDatasetCache) return localDatasetCache;
  if (!fs.existsSync(LOCAL_ENGWEBP_PATH)) return null;

  const gz = fs.readFileSync(LOCAL_ENGWEBP_PATH);
  const parsed = JSON.parse(zlib.gunzipSync(gz).toString("utf8"));

  const bookMap = new Map();
  for (const rawBook of parsed.books || []) {
    bookMap.set(rawBook.id, rawBook);
  }

  localDatasetCache = {
    translation: parsed.translation,
    books: parsed.books || [],
    bookMap,
  };
  return localDatasetCache;
}

/**
 * Extract plain readable Scripture text and metadata from a HelloAO verse content node.
 */
export function extractHelloAoVerse(content = [], footnotes = []) {
  const parts = [];
  let wordsOfJesus = false;
  const noteIds = [];

  for (const item of content) {
    if (typeof item === "string") {
      parts.push(item);
    } else if (item && typeof item === "object") {
      if (item.descriptive) continue;
      if (typeof item.text === "string") {
        parts.push(item.text);
        if (item.wordsOfJesus) wordsOfJesus = true;
      } else if (item.lineBreak) {
        parts.push(" ");
      } else if (item.noteId !== undefined) {
        noteIds.push(item.noteId);
      }
    }
  }

  let text = parts
    .join(" ")
    .replace(/\s+([,.;:!?’”)\]])/g, "$1")
    .replace(/([“‘(\[])\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  const attachedNotes = noteIds
    .map((id) => footnotes.find((f) => f.noteId === id)?.text)
    .filter(Boolean);

  if (!text && attachedNotes.length > 0) {
    text = `[${attachedNotes[0]}]`;
  }

  return {
    text,
    wordsOfJesus,
    notes: attachedNotes,
  };
}

function buildAdjacentInfo(book, chapterNum, direction) {
  let targetBook = book;
  let targetChapter = chapterNum + (direction === "next" ? 1 : -1);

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

  return {
    bookId: targetBook.apiId,
    slugId: targetBook.id,
    bookName: targetBook.name,
    chapter: targetChapter,
  };
}

function normalizeChapterOutput({
  txMeta,
  book,
  chapterNum,
  subtitle = null,
  rawVerses,
  footnotes = [],
  source = "local",
  cached = false,
}) {
  const translationId = txMeta.id;
  const translationAbbr = txMeta.abbreviation || txMeta.shortName || translationId;

  const verses = rawVerses.map((v) => {
    const verseNum = Number(v.verse);
    const ref = formatVerseReference({
      bookId: book.id,
      bookName: book.name,
      chapter: chapterNum,
      verse: verseNum,
    });
    return {
      key: makeVerseKey({
        translation: translationId,
        bookId: book.id,
        chapter: chapterNum,
        verse: verseNum,
      }),
      canonicalKey: makeCanonicalVerseId({
        bookId: book.id,
        chapter: chapterNum,
        verse: verseNum,
      }),
      verse: verseNum,
      text: v.text,
      wordsOfJesus: Boolean(v.wordsOfJesus),
      footnotes: Array.isArray(v.notes) ? v.notes : [],
      translationId,
      translation: translationAbbr,
      bookId: book.id,
      apiBookId: book.apiId,
      bookName: book.name,
      bookShortName: book.shortName,
      bookOrder: book.order,
      testament: book.testament,
      chapter: chapterNum,
      reference: ref,
    };
  });

  return {
    translationId,
    translationAbbreviation: translationAbbr,
    translationName: txMeta.name,
    translation: translationAbbr,
    license: txMeta.license,
    licenseUrl: txMeta.licenseUrl || null,
    copyright: txMeta.copyright || null,
    bookId: book.apiId,
    slugId: book.id,
    bookName: book.name,
    bookShortName: book.shortName,
    bookOrder: book.order,
    testament: book.testament,
    book,
    chapter: chapterNum,
    subtitle,
    source,
    cached,
    previousChapter: buildAdjacentInfo(book, chapterNum, "prev"),
    nextChapter: buildAdjacentInfo(book, chapterNum, "next"),
    verses,
    footnotes,
  };
}

function normalizeRemoteHelloAoChapter(payload, txMeta, book, chapterNum) {
  const chObj = payload?.chapter;
  const content = Array.isArray(chObj?.content) ? chObj.content : [];
  const footnotes = Array.isArray(chObj?.footnotes) ? chObj.footnotes : [];

  let subtitle = null;
  const rawVerses = [];

  for (const node of content) {
    if ((node.type === "hebrew_subtitle" || node.type === "heading") && Array.isArray(node.content)) {
      const headingText = node.content
        .map((x) => (typeof x === "string" ? x : x?.text || ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (!subtitle && headingText) subtitle = headingText;
    } else if (node.type === "verse") {
      const parsed = extractHelloAoVerse(node.content, footnotes);
      rawVerses.push({
        verse: Number(node.number),
        text: parsed.text,
        wordsOfJesus: parsed.wordsOfJesus,
        notes: parsed.notes,
      });
    }
  }

  if (rawVerses.length === 0) {
    throw new BibleServiceError(
      "MISSING_CHAPTER",
      `No verses found in ${book.name} ${chapterNum} (${txMeta.id}).`,
      404
    );
  }

  return normalizeChapterOutput({
    txMeta,
    book,
    chapterNum,
    subtitle,
    rawVerses,
    footnotes,
    source: "api",
    cached: false,
  });
}

function getLocalChapterInternal(txMeta, book, chapterNum) {
  if (txMeta.id !== DEFAULT_TRANSLATION_ID) return null;
  const store = getLocalEngwebpStore();
  if (!store) return null;
  const localBook = store.bookMap.get(book.apiId);
  const localChapter = localBook?.chapters?.[String(chapterNum)];
  if (!localChapter || !Array.isArray(localChapter.vs)) return null;

  const rawVerses = localChapter.vs.map((entry) => ({
    verse: entry.v,
    text: entry.t,
    wordsOfJesus: Boolean(entry.j),
    notes: Array.isArray(entry.fn) ? entry.fn : [],
  }));

  return normalizeChapterOutput({
    txMeta,
    book,
    chapterNum,
    subtitle: localChapter.h || null,
    rawVerses,
    footnotes: [],
    source: "local",
    cached: false,
  });
}

/**
 * Resolve verified translations (local registry + optional Free Use Bible API public-domain verification).
 */
export async function getTranslations({ includeRemote = false, source = "auto" } = {}) {
  assertServerRuntime();

  const cacheKey = `translations:${includeRemote ? "remote" : "verified"}:${source}`;
  const { value, cached } = await serverBibleCaches.translations.coalesce(cacheKey, async () => {
    let remoteMap = null;
    if (includeRemote && source !== "local") {
      try {
        const remote = await fetchRemoteJson("/api/available_translations.json");
        const list = Array.isArray(remote?.translations) ? remote.translations : [];
        remoteMap = new Map(list.map((item) => [item.id, item]));
      } catch {
        remoteMap = null;
      }
    }

    const baseList = VERIFIED_TRANSLATIONS.map((localMeta) => {
      const remoteMatch = remoteMap?.get(localMeta.id);
      if (!remoteMatch) return localMeta;
      const merged = normalizeRemoteTranslationRecord(remoteMatch);
      return isPublicDomainTranslation(merged) ? merged : localMeta;
    });

    return {
      defaultTranslationId: DEFAULT_TRANSLATION_ID,
      translations: baseList,
    };
  });

  return {
    ...value,
    cached,
  };
}

/**
 * Return ordered canonical books for a translation (with API verse/chapter counts when available).
 */
export async function getBooks(translationId = DEFAULT_TRANSLATION_ID, { source = "auto" } = {}) {
  assertServerRuntime();
  const txMeta = getTranslationMeta(translationId);
  if (!txMeta) {
    throw new BibleServiceError(
      "INVALID_TRANSLATION",
      `Unsupported or unverified translation "${translationId}".`,
      400
    );
  }

  const cacheKey = `books:${txMeta.id}:${source}`;
  const { value, cached } = await serverBibleCaches.books.coalesce(cacheKey, async () => {
    if (source !== "api" && txMeta.id === DEFAULT_TRANSLATION_ID) {
      const store = getLocalEngwebpStore();
      if (store) {
        return {
          translationId: txMeta.id,
          translationName: txMeta.name,
          translationAbbreviation: txMeta.abbreviation,
          source: "local",
          books: BIBLE_BOOKS.map((book) => {
            const localBook = store.bookMap.get(book.apiId);
            const chEntries = Object.values(localBook?.chapters || {});
            const totalVerses = chEntries.reduce((sum, c) => sum + (c.vs?.length || 0), 0);
            return {
              ...book,
              totalNumberOfVerses: totalVerses,
              availableLocally: Boolean(localBook),
            };
          }),
        };
      }
    }

    if (source === "local") {
      throw new BibleServiceError(
        "OFFLINE_ONLY",
        `${txMeta.name} (${txMeta.id}) requires online Free Use Bible API access.`,
        400
      );
    }

    const remote = await fetchRemoteJson(`/api/${encodeURIComponent(txMeta.id)}/books.json`);
    const remoteMap = new Map((remote?.books || []).map((b) => [b.id, b]));
    return {
      translationId: txMeta.id,
      translationName: txMeta.name,
      translationAbbreviation: txMeta.abbreviation,
      source: "api",
      books: BIBLE_BOOKS.map((book) => {
        const rb = remoteMap.get(book.apiId);
        return {
          ...book,
          totalNumberOfVerses: rb?.totalNumberOfVerses || null,
          availableLocally: txMeta.id === DEFAULT_TRANSLATION_ID && Boolean(getLocalEngwebpStore()),
        };
      }),
    };
  });

  return {
    ...value,
    cached,
  };
}

/**
 * Get canonical book metadata by slug ("john") or USFM ID ("JHN").
 */
export async function getBook(bookId, translationId = DEFAULT_TRANSLATION_ID, options = {}) {
  const book = resolveCanonicalBook(bookId);
  if (!book) {
    throw new BibleServiceError("INVALID_BOOK", `Unknown Bible book "${bookId}".`, 400);
  }
  const booksRes = await getBooks(translationId, options);
  return booksRes.books.find((b) => b.id === book.id) || book;
}

/**
 * Return normalized chapter descriptors for a book in the requested translation.
 */
export async function getChapters(
  bookId,
  translationId = DEFAULT_TRANSLATION_ID,
  options = {}
) {
  const book = await getBook(bookId, translationId, options);
  const store = translationId && resolveTranslationId(translationId) === DEFAULT_TRANSLATION_ID
    ? getLocalEngwebpStore()
    : null;
  const localBook = store?.bookMap?.get(book.apiId);

  return {
    translationId: resolveTranslationId(translationId),
    bookId: book.apiId,
    slugId: book.id,
    bookName: book.name,
    chapters: Array.from({ length: book.chapters }, (_, i) => {
      const chNum = i + 1;
      const localCh = localBook?.chapters?.[String(chNum)];
      return {
        chapter: chNum,
        verseCount: localCh?.vs?.length || null,
        availableLocally: Boolean(localCh),
        apiPath: `/api/bible/chapter?book=${book.id}&chapter=${chNum}&translation=${resolveTranslationId(
          translationId
        )}`,
      };
    }),
  };
}

/**
 * Retrieve and normalize a full chapter from local storage or the Free Use Bible API.
 */
export async function getChapter(
  bookId,
  chapter,
  translationId = DEFAULT_TRANSLATION_ID,
  { source = "auto" } = {}
) {
  assertServerRuntime();

  const txMeta = getTranslationMeta(translationId);
  if (!txMeta) {
    throw new BibleServiceError(
      "INVALID_TRANSLATION",
      `Unsupported or unverified translation "${translationId}".`,
      400
    );
  }

  const book = resolveCanonicalBook(bookId);
  if (!book) {
    throw new BibleServiceError("INVALID_BOOK", `Unknown Bible book "${bookId}".`, 400);
  }

  const chNum = Number(chapter);
  if (Number.isNaN(chNum) || !Number.isInteger(chNum) || chNum < 1 || chNum > book.chapters) {
    throw new BibleServiceError(
      "MISSING_CHAPTER",
      `${book.name} has ${book.chapters} chapters; chapter "${chapter}" is invalid.`,
      404,
      { bookId: book.id, apiBookId: book.apiId, maxChapter: book.chapters }
    );
  }

  const cacheKey = `${source}:${txMeta.id}:${book.apiId}:${chNum}`;
  const { value, cached } = await serverBibleCaches.chapters.coalesce(cacheKey, async () => {
    if (source !== "api") {
      const localResult = getLocalChapterInternal(txMeta, book, chNum);
      if (localResult) return localResult;
    }

    if (source === "local") {
      if (txMeta.id === HINDI_TRANSLATION_ID) {
        const hindiSample = SAMPLE_HINDI_CHAPTERS?.[book.id]?.[chNum];
        if (Array.isArray(hindiSample) && hindiSample.length > 0) {
          return normalizeChapterOutput({
            txMeta,
            book,
            chapterNum: chNum,
            rawVerses: hindiSample,
            source: "local",
            cached: false,
          });
        }
      }
      throw new BibleServiceError(
        "OFFLINE_ONLY",
        `${book.name} ${chNum} in ${txMeta.name} (${txMeta.id}) is not in local storage while offline-only mode is active.`,
        503
      );
    }

    try {
      const remotePayload = await fetchRemoteJson(
        `/api/${encodeURIComponent(txMeta.id)}/${encodeURIComponent(book.apiId)}/${chNum}.json`
      );
      return normalizeRemoteHelloAoChapter(remotePayload, txMeta, book, chNum);
    } catch (remoteErr) {
      if (txMeta.id === HINDI_TRANSLATION_ID) {
        const hindiSample = SAMPLE_HINDI_CHAPTERS?.[book.id]?.[chNum];
        if (Array.isArray(hindiSample) && hindiSample.length > 0) {
          return normalizeChapterOutput({
            txMeta,
            book,
            chapterNum: chNum,
            rawVerses: hindiSample,
            source: "local",
            cached: false,
          });
        }
      }
      throw remoteErr;
    }
  });

  return {
    ...value,
    cached,
  };
}

/**
 * Retrieve a single normalized verse.
 */
export async function getVerse(
  bookId,
  chapter,
  verseNumber,
  translationId = DEFAULT_TRANSLATION_ID,
  options = {}
) {
  const ch = await getChapter(bookId, chapter, translationId, options);
  const vNum = Number(verseNumber);
  const match = ch.verses.find((v) => v.verse === vNum);
  if (!match) {
    throw new BibleServiceError(
      "INVALID_REFERENCE",
      `${ch.bookName} ${ch.chapter}:${verseNumber} does not exist in ${ch.translationName}.`,
      404
    );
  }
  return {
    translationId: ch.translationId,
    translationName: ch.translationName,
    translationAbbreviation: ch.translationAbbreviation,
    bookId: ch.bookId,
    slugId: ch.slugId,
    bookName: ch.bookName,
    chapter: ch.chapter,
    verse: match,
    cached: ch.cached,
    source: ch.source,
  };
}

/**
 * Retrieve either a single verse or contiguous verse range from a string reference ("John 3:16-18")
 * or structured coordinate ({ bookId, chapter, verse, endVerse }).
 */
export async function getPassage(
  referenceOrCoord,
  translationId = DEFAULT_TRANSLATION_ID,
  options = {}
) {
  const coord = normalizeScriptureCoordinate(referenceOrCoord);
  if (!coord.ok) {
    throw new BibleServiceError(coord.code, coord.error, coord.code === "MISSING_CHAPTER" ? 404 : 400);
  }

  const ch = await getChapter(coord.book.id, coord.chapter, translationId, options);
  const start = coord.verse ? Number(coord.verse) : 1;
  const end = coord.endVerse ? Number(coord.endVerse) : coord.verse ? start : ch.verses.length;

  const verses = ch.verses.filter((v) => v.verse >= start && v.verse <= end);
  if (verses.length === 0) {
    throw new BibleServiceError(
      "INVALID_REFERENCE",
      `Verse ${start}${end !== start ? `-${end}` : ""} not found in ${ch.bookName} ${ch.chapter}.`,
      404
    );
  }

  return {
    translationId: ch.translationId,
    translationName: ch.translationName,
    translationAbbreviation: ch.translationAbbreviation,
    translation: ch.translationAbbreviation,
    bookId: ch.bookId,
    slugId: ch.slugId,
    bookName: ch.bookName,
    book: ch.book,
    chapter: ch.chapter,
    verse: start,
    endVerse: end,
    verses,
    text: verses.map((v) => v.text).join(" "),
    reference: formatVerseReference({
      bookId: ch.book.id,
      bookName: ch.book.name,
      chapter: ch.chapter,
      verse: start,
      endVerse: end !== start ? end : undefined,
    }),
    source: ch.source,
    cached: ch.cached,
  };
}

function getIndexedLocalCorpus(translationId = DEFAULT_TRANSLATION_ID) {
  const txMeta = getTranslationMeta(translationId);
  if (!txMeta || txMeta.id !== DEFAULT_TRANSLATION_ID) return null;

  if (corpusIndexByTranslation.has(txMeta.id)) {
    return corpusIndexByTranslation.get(txMeta.id);
  }

  const store = getLocalEngwebpStore();
  if (!store) return null;

  const chapters = [];
  for (const book of BIBLE_BOOKS) {
    for (let c = 1; c <= book.chapters; c += 1) {
      const ch = getLocalChapterInternal(txMeta, book, c);
      if (ch) chapters.push(ch);
    }
  }

  const index = buildSearchIndex(chapters);
  corpusIndexByTranslation.set(txMeta.id, index);
  return index;
}

/**
 * Search Scripture cleanly on the server:
 * - Full-Bible pre-indexed search across all 31,103 verses for ENGWEBP
 * - Reference lookup resolves directly in any selected verified translation (single chapter fetch + cache)
 * - Keyword search in remote translations searches cached chapters + resolves canonical index hits without bulk re-downloading
 */
export async function searchBible(
  query,
  translationId = DEFAULT_TRANSLATION_ID,
  {
    bookId = "all",
    testament = "all",
    wordsOfJesusOnly = false,
    matchMode = "all",
    limit = 40,
    source = "auto",
  } = {}
) {
  assertServerRuntime();
  const txMeta = getTranslationMeta(translationId);
  if (!txMeta) {
    throw new BibleServiceError(
      "INVALID_TRANSLATION",
      `Unsupported or unverified translation "${translationId}".`,
      400
    );
  }

  const trimmed = String(query || "").trim();
  if (!trimmed) {
    return {
      translationId: txMeta.id,
      translationName: txMeta.name,
      translationAbbreviation: txMeta.abbreviation,
      query: "",
      referenceMatch: null,
      bookMatches: [],
      verseMatches: [],
      totalMatched: 0,
      isHinglishDetected: false,
      matchedConcepts: [],
      expandedHighlightTerms: [],
      cached: true,
    };
  }

  const cacheKey = `search:${txMeta.id}:${source}:${bookId}:${testament}:${
    wordsOfJesusOnly ? 1 : 0
  }:${matchMode}:${limit}:${trimmed.toLowerCase()}`;
  const { value, cached } = await serverBibleCaches.search.coalesce(cacheKey, async () => {
    const cachedChaptersForTx = [];
    for (const entry of serverBibleCaches.chapters.store.values()) {
      if (entry?.value?.translationId === txMeta.id) {
        cachedChaptersForTx.push(entry.value);
      }
    }

    const localCorpus = getIndexedLocalCorpus(txMeta.id);
    let searchRes;

    const searchOpts = {
      bookFilter: bookId,
      testament,
      wordsOfJesusOnly,
      matchMode,
      limit,
    };

    if (localCorpus) {
      searchRes = searchIndexedCorpus(localCorpus, trimmed, searchOpts);
    } else {
      const cachedRes =
        cachedChaptersForTx.length > 0
          ? searchIndexedCorpus(buildSearchIndex(cachedChaptersForTx), trimmed, searchOpts)
          : {
              referenceCoord: null,
              bookMatches: [],
              verseMatches: [],
              totalMatched: 0,
              isHinglishDetected: false,
              matchedConcepts: [],
              expandedHighlightTerms: [],
            };

      const fallbackIndex = getIndexedLocalCorpus(DEFAULT_TRANSLATION_ID) || [];
      const fallbackRes = searchIndexedCorpus(fallbackIndex, trimmed, searchOpts);

      const seenCanonical = new Set(cachedRes.verseMatches.map((v) => v.canonicalKey));
      const mergedVerses = [
        ...cachedRes.verseMatches,
        ...fallbackRes.verseMatches.filter((v) => !seenCanonical.has(v.canonicalKey)),
      ].slice(0, Math.min(Math.max(Number(limit) || 40, 1), 100));

      searchRes = {
        referenceCoord: cachedRes.referenceCoord || fallbackRes.referenceCoord,
        bookMatches: cachedRes.bookMatches?.length > 0 ? cachedRes.bookMatches : fallbackRes.bookMatches,
        verseMatches: mergedVerses,
        totalMatched: Math.max(cachedRes.totalMatched, fallbackRes.totalMatched),
        isHinglishDetected:
          cachedRes.isHinglishDetected || fallbackRes.isHinglishDetected,
        matchedConcepts:
          cachedRes.matchedConcepts?.length > 0
            ? cachedRes.matchedConcepts
            : fallbackRes.matchedConcepts,
        expandedHighlightTerms:
          cachedRes.expandedHighlightTerms?.length > 0
            ? cachedRes.expandedHighlightTerms
            : fallbackRes.expandedHighlightTerms,
      };
    }

    // Resolve exact reference match in target translation
    let referenceMatch = null;
    if (searchRes.referenceCoord) {
      try {
        const refCh = await getChapter(
          searchRes.referenceCoord.book.id,
          searchRes.referenceCoord.chapter,
          txMeta.id,
          { source }
        );
        const vNum = searchRes.referenceCoord.verse || 1;
        const targetVerse = refCh.verses.find((v) => v.verse === vNum) || refCh.verses[0];
        referenceMatch = {
          book: refCh.book,
          bookId: refCh.slugId,
          apiBookId: refCh.bookId,
          chapter: refCh.chapter,
          verse: targetVerse?.verse || vNum,
          endVerse: searchRes.referenceCoord.endVerse || null,
          translationId: txMeta.id,
          translation: txMeta.abbreviation,
          inSample: true,
          previewText: targetVerse?.text || null,
          reference: formatVerseReference({
            bookId: refCh.book.id,
            bookName: refCh.book.name,
            chapter: refCh.chapter,
            verse: searchRes.referenceCoord.verse || undefined,
            endVerse: searchRes.referenceCoord.endVerse || undefined,
          }),
        };
      } catch {
        referenceMatch = null;
      }
    }

    return {
      translationId: txMeta.id,
      translationName: txMeta.name,
      translationAbbreviation: txMeta.abbreviation,
      indexedFromTranslationId:
        localCorpus ? txMeta.id : DEFAULT_TRANSLATION_ID,
      query: trimmed,
      referenceMatch,
      bookMatches: searchRes.bookMatches,
      verseMatches: searchRes.verseMatches,
      totalMatched: searchRes.totalMatched,
      isHinglishDetected: Boolean(searchRes.isHinglishDetected),
      matchedConcepts: searchRes.matchedConcepts || [],
      expandedHighlightTerms: searchRes.expandedHighlightTerms || [],
    };
  });

  return {
    ...value,
    cached,
  };
}

export function getServerCacheDiagnostics() {
  return {
    translations: serverBibleCaches.translations.getStats(),
    books: serverBibleCaches.books.getStats(),
    chapters: serverBibleCaches.chapters.getStats(),
    search: serverBibleCaches.search.getStats(),
    indexedTranslations: Array.from(corpusIndexByTranslation.keys()),
  };
}

export function clearServerBibleCaches() {
  serverBibleCaches.translations.clear();
  serverBibleCaches.books.clear();
  serverBibleCaches.chapters.clear();
  serverBibleCaches.search.clear();
  corpusIndexByTranslation.clear();
  localDatasetCache = null;
}
