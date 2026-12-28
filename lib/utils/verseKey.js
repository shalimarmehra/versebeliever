import { BIBLE_BOOKS, getBookById } from "@/data/bibleBooks";
import { resolveHinglishOrHindiBook } from "@/lib/bible/hinglishSearch";

/**
 * Canonical verse key format: `${translation}:${bookId}:${chapter}:${verse}`
 */
export function makeVerseKey({ translation = "WEB", bookId, chapter, verse }) {
  return `${translation}:${bookId}:${Number(chapter)}:${Number(verse)}`;
}

export function parseVerseKey(key) {
  if (!key || typeof key !== "string") return null;
  const parts = key.split(":");
  if (parts.length !== 4) return null;
  const [translation, bookId, chapterStr, verseStr] = parts;
  const chapter = Number(chapterStr);
  const verse = Number(verseStr);
  if (!bookId || Number.isNaN(chapter) || Number.isNaN(verse)) return null;
  return { translation, bookId, chapter, verse };
}

export function makeChapterKey({ translation = "WEB", bookId, chapter }) {
  return `${translation}:${bookId}:${Number(chapter)}`;
}

export function formatVerseReference({ bookId, bookName, chapter, verse, endVerse }) {
  const name = bookName || getBookById(bookId)?.name || bookId;
  if (!chapter) return name;
  if (!verse) return `${name} ${chapter}`;
  if (endVerse && endVerse !== verse) {
    return `${name} ${chapter}:${verse}-${endVerse}`;
  }
  return `${name} ${chapter}:${verse}`;
}

/**
 * Format multiple selected verses cleanly (combining contiguous ranges when on the same chapter).
 */
export function formatSelectionReference(verses) {
  if (!Array.isArray(verses) || verses.length === 0) return "";
  const sorted = [...verses].sort((a, b) => {
    if (a.bookId !== b.bookId) return (a.bookOrder || 0) - (b.bookOrder || 0);
    if (a.chapter !== b.chapter) return a.chapter - b.chapter;
    return a.verse - b.verse;
  });

  const first = sorted[0];
  const sameChapter = sorted.every(
    (v) => v.bookId === first.bookId && v.chapter === first.chapter
  );

  if (!sameChapter) {
    return sorted
      .map((v) => formatVerseReference(v))
      .join("; ");
  }

  const bookName = first.bookName || getBookById(first.bookId)?.name || first.bookId;
  const ranges = [];
  let start = sorted[0].verse;
  let prev = sorted[0].verse;

  for (let i = 1; i < sorted.length; i += 1) {
    const curr = sorted[i].verse;
    if (curr === prev + 1) {
      prev = curr;
    } else if (curr !== prev) {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = curr;
      prev = curr;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);

  return `${bookName} ${first.chapter}:${ranges.join(", ")}`;
}

const BOOK_ALIASES = {
  gen: "genesis",
  ge: "genesis",
  ex: "exodus",
  exod: "exodus",
  lev: "leviticus",
  num: "numbers",
  deut: "deuteronomy",
  dt: "deuteronomy",
  josh: "joshua",
  judg: "judges",
  jdg: "judges",
  "1sam": "1-samuel",
  "1 sam": "1-samuel",
  "2sam": "2-samuel",
  "2 sam": "2-samuel",
  "1kgs": "1-kings",
  "1 kgs": "1-kings",
  "2kgs": "2-kings",
  "2 kgs": "2-kings",
  "1chr": "1-chronicles",
  "1 chr": "1-chronicles",
  "2chr": "2-chronicles",
  "2 chr": "2-chronicles",
  neh: "nehemiah",
  esth: "esther",
  ps: "psalms",
  psa: "psalms",
  psalm: "psalms",
  prov: "proverbs",
  prv: "proverbs",
  eccl: "ecclesiastes",
  ecc: "ecclesiastes",
  song: "song-of-solomon",
  sos: "song-of-solomon",
  isa: "isaiah",
  jer: "jeremiah",
  lam: "lamentations",
  ezek: "ezekiel",
  dan: "daniel",
  hos: "hosea",
  obad: "obadiah",
  mic: "micah",
  nah: "nahum",
  hab: "habakkuk",
  zeph: "zephaniah",
  hag: "haggai",
  zech: "zechariah",
  mal: "malachi",
  mt: "matthew",
  mat: "matthew",
  matt: "matthew",
  mk: "mark",
  mrk: "mark",
  lk: "luke",
  luk: "luke",
  jn: "john",
  jhn: "john",
  joh: "john",
  rom: "romans",
  rm: "romans",
  "1cor": "1-corinthians",
  "1 cor": "1-corinthians",
  "2cor": "2-corinthians",
  "2 cor": "2-corinthians",
  gal: "galatians",
  eph: "ephesians",
  phil: "philippians",
  php: "philippians",
  col: "colossians",
  "1thess": "1-thessalonians",
  "1 thess": "1-thessalonians",
  "1th": "1-thessalonians",
  "2thess": "2-thessalonians",
  "2 thess": "2-thessalonians",
  "2th": "2-thessalonians",
  "1tim": "1-timothy",
  "1 tim": "1-timothy",
  "2tim": "2-timothy",
  "2 tim": "2-timothy",
  phlm: "philemon",
  heb: "hebrews",
  jas: "james",
  jm: "james",
  "1pet": "1-peter",
  "1 pet": "1-peter",
  "2pet": "2-peter",
  "2 pet": "2-peter",
  "1jn": "1-john",
  "1 jn": "1-john",
  "1john": "1-john",
  "2jn": "2-john",
  "2 jn": "2-john",
  "2john": "2-john",
  "3jn": "3-john",
  "3 jn": "3-john",
  "3john": "3-john",
  rev: "revelation",
};

/**
 * Parse natural Scripture references across English, Hindi Devanagari, and Hinglish:
 * "John 3:16", "Jn 3:16", "John 3 16", "1Cor 13:4-7", "yuhanna 3:16", "matti 5 8", "भजन संहिता 23"
 */
export function parseScriptureReference(input) {
  if (!input || typeof input !== "string") return null;
  const cleaned = input.trim().replace(/\s+/g, " ");
  if (!cleaned) return null;

  const match = cleaned.match(
    /^((?:[1-3]\s*)?[\p{L}\p{M}.]+(?:\s+[\p{L}\p{M}.]+)*?)(?:(?:\s+|(?=\d))(\d+)(?:[:\s]+(\d+)(?:\s*[-–]\s*(\d+))?)?)?$/u
  );
  if (!match) return null;

  const rawBook = match[1].replace(/\./g, "").trim().toLowerCase();
  const compactBook = rawBook.replace(/\s+/g, "");
  const chapter = match[2] ? Number(match[2]) : null;
  const verse = match[3] ? Number(match[3]) : null;
  const endVerse = match[4] ? Number(match[4]) : null;

  const aliasId = BOOK_ALIASES[rawBook] || BOOK_ALIASES[compactBook];
  const book =
    (aliasId && getBookById(aliasId)) ||
    resolveHinglishOrHindiBook(rawBook) ||
    BIBLE_BOOKS.find((b) => {
      const name = b.name.toLowerCase();
      const short = b.shortName.toLowerCase();
      const id = b.id.toLowerCase();
      return (
        name === rawBook ||
        short === rawBook ||
        id === rawBook ||
        id.replace(/-/g, "") === compactBook ||
        (rawBook.length >= 3 && name.startsWith(rawBook))
      );
    });

  if (!book) return null;
  if (chapter !== null && (chapter < 1 || chapter > book.chapters)) {
    return { book, chapter: null, verse: null, endVerse: null, outOfRangeChapter: chapter };
  }

  return {
    book,
    chapter: chapter || 1,
    hasExplicitChapter: chapter !== null,
    verse,
    endVerse,
  };
}

/**
 * Parse a freeform search query into exact quoted phrases and keyword terms.
 */
export function parseSearchQuery(rawQuery) {
  const clean = String(rawQuery || "").trim();
  if (!clean) {
    return { phrases: [], terms: [], highlightTerms: [] };
  }

  const phrases = [];
  const remainder = clean
    .replace(/"([^"]+)"/g, (_, inner) => {
      const normalized = inner.trim().toLowerCase().replace(/\s+/g, " ");
      if (normalized) phrases.push(normalized);
      return " ";
    })
    .replace(/["']/g, " ")
    .trim();

  const terms = remainder
    ? remainder
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
    : [];

  const highlightTerms = [...phrases, ...terms.filter((t) => t.length >= 2)];
  return { phrases, terms, highlightTerms };
}

/**
 * Deterministic day-of-year index based on local calendar date (YYYY-MM-DD)
 * so the Daily Verse remains stable across refreshes throughout each day.
 */
export function getLocalDateStamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getUtcDateStamp(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDeterministicDailyIndex(totalCount, date = new Date(), { utc = false } = {}) {
  if (!totalCount || totalCount <= 0) return 0;
  const stamp = utc ? getUtcDateStamp(date) : getLocalDateStamp(date);
  let hash = 0;
  for (let i = 0; i < stamp.length; i += 1) {
    hash = (hash * 31 + stamp.charCodeAt(i)) >>> 0;
  }
  return hash % totalCount;
}

export function formatReadableDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatRelativeDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}
