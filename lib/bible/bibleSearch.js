import { BIBLE_BOOKS } from "@/data/bibleBooks";
import {
  formatVerseReference,
  normalizeScriptureCoordinate,
  parseSearchQuery,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";

/**
 * Build a searchable index array from normalized chapter objects.
 * Pre-computes lowercase strings once so subsequent searches run in sub-millisecond time.
 */
export function buildSearchIndex(chaptersIterable) {
  const entries = [];
  for (const ch of chaptersIterable) {
    if (!ch || !Array.isArray(ch.verses)) continue;
    const book = ch.book || resolveCanonicalBook(ch.slugId || ch.bookId);
    if (!book) continue;
    for (const v of ch.verses) {
      const text = String(v.text || "");
      const ref =
        v.reference ||
        formatVerseReference({
          bookId: book.id,
          bookName: book.name,
          chapter: ch.chapter,
          verse: v.verse,
        });
      entries.push({
        verse: {
          ...v,
          bookId: book.id,
          apiBookId: book.apiId,
          bookName: book.name,
          bookShortName: book.shortName,
          bookOrder: book.order,
          chapter: ch.chapter,
          reference: ref,
        },
        bookId: book.id,
        apiBookId: book.apiId,
        bookOrder: book.order,
        chapter: ch.chapter,
        verseNumber: v.verse,
        textLower: text.toLowerCase(),
        refLower: ref.toLowerCase(),
      });
    }
  }

  entries.sort((a, b) => {
    if (a.bookOrder !== b.bookOrder) return a.bookOrder - b.bookOrder;
    if (a.chapter !== b.chapter) return a.chapter - b.chapter;
    return a.verseNumber - b.verseNumber;
  });

  return entries;
}

export function matchesSearchTokens(haystack, { phrases, terms }, altHaystack = "") {
  for (const phrase of phrases) {
    if (!haystack.includes(phrase) && !altHaystack.includes(phrase)) {
      return false;
    }
  }
  for (const term of terms) {
    if (!haystack.includes(term) && !altHaystack.includes(term)) {
      return false;
    }
  }
  return phrases.length > 0 || terms.length > 0;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Execute keyword, exact quoted phrase, book name, and reference search over a pre-indexed corpus.
 */
export function searchIndexedCorpus(corpus, rawQuery, options = {}) {
  const query = String(rawQuery || "").trim();
  const { bookFilter = "all", limit = 40 } = options;

  if (!query) {
    return {
      query: "",
      referenceCoord: null,
      bookMatches: [],
      verseMatches: [],
      totalMatched: 0,
    };
  }

  const parsedFilterBook =
    bookFilter && bookFilter !== "all" ? resolveCanonicalBook(bookFilter) : null;
  const targetBookId = parsedFilterBook ? parsedFilterBook.id : "all";

  const parsedTokens = parseSearchQuery(query);
  const fullPhrase =
    parsedTokens.phrases[0] ||
    (parsedTokens.terms.length > 1 ? parsedTokens.terms.join(" ") : "");

  const coord = normalizeScriptureCoordinate(query);
  const referenceCoord = coord.ok ? coord : null;

  const cleanBookQuery = query.toLowerCase().replace(/\./g, "").trim();
  const bookMatches =
    parsedTokens.phrases.length === 0
      ? BIBLE_BOOKS.filter(
          (b) =>
            b.name.toLowerCase().includes(cleanBookQuery) ||
            b.shortName.toLowerCase().includes(cleanBookQuery) ||
            b.apiId.toLowerCase() === cleanBookQuery
        ).slice(0, 6)
      : [];

  let singleWordRegex = null;
  if (parsedTokens.terms.length === 1 && parsedTokens.terms[0].length > 0) {
    singleWordRegex = new RegExp(`\\b${escapeRegExp(parsedTokens.terms[0])}\\b`);
  }

  const scored = [];
  if (parsedTokens.phrases.length > 0 || parsedTokens.terms.length > 0) {
    for (const item of corpus) {
      if (targetBookId !== "all" && item.bookId !== targetBookId) continue;
      if (!matchesSearchTokens(item.textLower, parsedTokens, item.refLower)) continue;

      let score = 1;
      if (fullPhrase && item.textLower.includes(fullPhrase)) score += 5;
      if (singleWordRegex && singleWordRegex.test(item.textLower)) score += 2;
      if (item.refLower === cleanBookQuery) score += 8;

      scored.push({
        score,
        order: item.bookOrder * 1000000 + item.chapter * 1000 + item.verseNumber,
        verse: item.verse,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.order - b.order;
  });

  const safeLimit = Math.min(Math.max(Number(limit) || 40, 1), 100);
  return {
    query,
    referenceCoord,
    bookMatches,
    verseMatches: scored.slice(0, safeLimit).map((s) => s.verse),
    totalMatched: scored.length,
  };
}
