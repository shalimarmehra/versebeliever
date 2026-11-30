import {
  BIBLE_BOOKS,
  BIBLE_BOOK_API_MAP,
  BIBLE_BOOK_MAP,
  getBookById,
} from "@/data/bibleBooks";
import { resolveTranslationId } from "@/lib/bible/bibleTranslations";
import {
  formatReadableDate,
  formatRelativeDate,
  formatSelectionReference,
  formatVerseReference,
  getDeterministicDailyIndex,
  getLocalDateStamp,
  makeChapterKey,
  makeVerseKey,
  parseScriptureReference,
  parseSearchQuery,
  parseVerseKey,
} from "@/lib/utils/verseKey";

export {
  formatReadableDate,
  formatRelativeDate,
  formatSelectionReference,
  formatVerseReference,
  getBookById,
  getDeterministicDailyIndex,
  getLocalDateStamp,
  makeChapterKey,
  makeVerseKey,
  parseScriptureReference,
  parseSearchQuery,
  parseVerseKey,
};

/**
 * Resolve a Bible book from slug ("john"), USFM/API ID ("JHN"), name, or abbreviation.
 */
export function resolveCanonicalBook(bookInput) {
  if (!bookInput) return null;
  if (typeof bookInput === "object" && bookInput.id) {
    return getBookById(bookInput.id) || getBookById(bookInput.apiId);
  }
  const str = String(bookInput).trim();
  if (!str) return null;

  const upper = str.toUpperCase();
  if (BIBLE_BOOK_API_MAP[upper]) return BIBLE_BOOK_API_MAP[upper];

  const lower = str.toLowerCase();
  if (BIBLE_BOOK_MAP[lower]) return BIBLE_BOOK_MAP[lower];

  const parsed = parseScriptureReference(str);
  if (parsed?.book) return parsed.book;

  return getBookById(str);
}

export function toApiBookId(bookInput) {
  return resolveCanonicalBook(bookInput)?.apiId || null;
}

export function toAppBookId(bookInput) {
  return resolveCanonicalBook(bookInput)?.id || null;
}

/**
 * Build a translation-independent canonical coordinate key (`john:3:16`)
 * so saved bookmarks, highlights, notes, and history stay compatible across translations.
 */
export function makeCanonicalVerseId(input) {
  if (!input) return null;
  if (typeof input === "string") {
    const parsed = parseAnyVerseKey(input);
    if (!parsed) return null;
    return `${parsed.bookId}:${parsed.chapter}:${parsed.verse}`;
  }
  const book = resolveCanonicalBook(input.bookId || input.apiBookId);
  const chapter = Number(input.chapter);
  const verse = Number(input.verse);
  if (!book || Number.isNaN(chapter) || Number.isNaN(verse)) return null;
  return `${book.id}:${chapter}:${verse}`;
}

/**
 * Parse keys in any supported form:
 * - "WEB:john:3:16"
 * - "ENGWEBP:john:3:16"
 * - "BSB:JHN:3:16"
 * - "john:3:16"
 */
export function parseAnyVerseKey(key) {
  if (!key || typeof key !== "string") return null;
  const parts = key.split(":");
  if (parts.length === 4) {
    const [rawTx, rawBook, chStr, vStr] = parts;
    const book = resolveCanonicalBook(rawBook);
    const chapter = Number(chStr);
    const verse = Number(vStr);
    if (!book || Number.isNaN(chapter) || Number.isNaN(verse)) return null;
    return {
      translationId: resolveTranslationId(rawTx) || rawTx,
      rawTranslation: rawTx,
      bookId: book.id,
      apiBookId: book.apiId,
      book,
      chapter,
      verse,
      canonicalId: `${book.id}:${chapter}:${verse}`,
    };
  }
  if (parts.length === 3) {
    const [rawBook, chStr, vStr] = parts;
    const book = resolveCanonicalBook(rawBook);
    const chapter = Number(chStr);
    const verse = Number(vStr);
    if (!book || Number.isNaN(chapter) || Number.isNaN(verse)) return null;
    return {
      translationId: null,
      rawTranslation: null,
      bookId: book.id,
      apiBookId: book.apiId,
      book,
      chapter,
      verse,
      canonicalId: `${book.id}:${chapter}:${verse}`,
    };
  }
  return null;
}

/**
 * Resolve either a freeform Scripture reference ("Jn 3:16-18", "JHN 3:16") or structured coordinate.
 */
export function normalizeScriptureCoordinate(referenceOrCoord) {
  if (!referenceOrCoord) {
    return { ok: false, code: "INVALID_REFERENCE", error: "Scripture reference is required." };
  }

  if (typeof referenceOrCoord === "string") {
    const trimmed = referenceOrCoord.trim();
    const firstPart = trimmed.split(/\s+/)[0]?.toUpperCase();
    // Support API USFM code references like "JHN 3:16" or "1CO 13:4-7"
    const apiMatch = trimmed.match(
      /^([1-3]?[A-Za-z]{2,3})(?:\s+(\d+)(?::(\d+)(?:\s*[-–]\s*(\d+))?)?)?$/
    );
    if (apiMatch && BIBLE_BOOK_API_MAP[apiMatch[1].toUpperCase()]) {
      const book = BIBLE_BOOK_API_MAP[apiMatch[1].toUpperCase()];
      const chapter = apiMatch[2] ? Number(apiMatch[2]) : 1;
      const verse = apiMatch[3] ? Number(apiMatch[3]) : null;
      const endVerse = apiMatch[4] ? Number(apiMatch[4]) : null;
      if (chapter < 1 || chapter > book.chapters) {
        return {
          ok: false,
          code: "MISSING_CHAPTER",
          book,
          chapter,
          error: `${book.name} has ${book.chapters} chapters; chapter ${chapter} does not exist.`,
        };
      }
      return { ok: true, book, chapter, verse, endVerse };
    }

    const parsed = parseScriptureReference(trimmed);
    if (!parsed) {
      if (firstPart && BIBLE_BOOKS.every((b) => b.apiId !== firstPart)) {
        return {
          ok: false,
          code: "INVALID_REFERENCE",
          error: `Could not parse Scripture reference "${trimmed}".`,
        };
      }
      return {
        ok: false,
        code: "INVALID_REFERENCE",
        error: `Could not parse Scripture reference "${trimmed}".`,
      };
    }

    if (parsed.outOfRangeChapter) {
      return {
        ok: false,
        code: "MISSING_CHAPTER",
        book: parsed.book,
        chapter: parsed.outOfRangeChapter,
        error: `${parsed.book.name} has ${parsed.book.chapters} chapters.`,
      };
    }

    return {
      ok: true,
      book: parsed.book,
      chapter: parsed.chapter || 1,
      verse: parsed.verse || null,
      endVerse: parsed.endVerse || null,
    };
  }

  const book = resolveCanonicalBook(referenceOrCoord.bookId || referenceOrCoord.apiBookId);
  if (!book) {
    return {
      ok: false,
      code: "INVALID_BOOK",
      error: `Unknown Bible book "${referenceOrCoord.bookId || referenceOrCoord.apiBookId || ""}".`,
    };
  }

  const chapter = Number(referenceOrCoord.chapter || 1);
  if (Number.isNaN(chapter) || chapter < 1 || chapter > book.chapters) {
    return {
      ok: false,
      code: "MISSING_CHAPTER",
      book,
      chapter,
      error: `${book.name} chapter ${chapter} is outside canonical range (1-${book.chapters}).`,
    };
  }

  const verse = referenceOrCoord.verse ? Number(referenceOrCoord.verse) : null;
  const endVerse = referenceOrCoord.endVerse ? Number(referenceOrCoord.endVerse) : null;

  return { ok: true, book, chapter, verse, endVerse };
}

/**
 * Create a stable Scripture reference metadata payload suitable for bookmarks, highlights, notes, and history.
 */
export function buildStableVerseReference({
  bookId,
  apiBookId,
  chapter,
  verse,
  endVerse = null,
  translationId = "ENGWEBP",
}) {
  const book = resolveCanonicalBook(bookId || apiBookId);
  if (!book) return null;
  const resolvedTx = resolveTranslationId(translationId, { fallbackToDefault: true });
  const ch = Number(chapter);
  const v = Number(verse);
  return {
    translationId: resolvedTx,
    bookId: book.id,
    apiBookId: book.apiId,
    bookName: book.name,
    bookOrder: book.order,
    chapter: ch,
    verse: v,
    endVerse: endVerse ? Number(endVerse) : null,
    canonicalId: `${book.id}:${ch}:${v}`,
    verseKey: `${resolvedTx}:${book.id}:${ch}:${v}`,
    reference: formatVerseReference({
      bookId: book.id,
      bookName: book.name,
      chapter: ch,
      verse: v,
      endVerse: endVerse || undefined,
    }),
  };
}
