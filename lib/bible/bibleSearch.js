import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { getHindiBookName } from "@/data/hindiBookNames";
import { SAMPLE_HINDI_CHAPTERS } from "@/data/sampleHindiData";
import {
  formatVerseReference,
  normalizeScriptureCoordinate,
  parseSearchQuery,
  resolveCanonicalBook,
} from "@/lib/bible/bibleReferences";
import {
  collapseHinglishSchwa,
  devanagariToHinglish,
  expandHinglishQuery,
  findMatchingBooksMultiLang,
  normalizeHinglishWord,
} from "@/lib/bible/hinglishSearch";

function lookupDefaultHindiVerse(bookId, chapter, verseNum, extraHindiByCoord = null) {
  if (extraHindiByCoord) {
    const chVerses = extraHindiByCoord.get(`${bookId}:${chapter}`);
    if (Array.isArray(chVerses)) {
      const hit = chVerses.find((hv) => Number(hv.verse) === Number(verseNum));
      if (hit?.text) return hit.text;
    }
  }
  const chList = SAMPLE_HINDI_CHAPTERS?.[bookId]?.[String(chapter)];
  if (!Array.isArray(chList)) return "";
  const hit = chList.find((hv) => Number(hv.verse) === Number(verseNum));
  return hit?.text || "";
}

/**
 * Build a searchable index array from normalized chapter objects.
 * Pre-computes English, Devanagari Hindi, and Romanized Hinglish strings once so searches run in milliseconds.
 */
export function buildSearchIndex(chaptersIterable, options = {}) {
  const { extraHindiByCoord = null } = options;
  const entries = [];
  for (const ch of chaptersIterable) {
    if (!ch || !Array.isArray(ch.verses)) continue;
    const book = ch.book || resolveCanonicalBook(ch.slugId || ch.bookId);
    if (!book) continue;
    const hiBook = getHindiBookName(book.id)?.name || "";

    for (const v of ch.verses) {
      const text = String(v.text || "");
      const hindiText =
        v.hindiText ||
        (ch.translationId === "HINIRV"
          ? text
          : lookupDefaultHindiVerse(book.id, ch.chapter, v.verse, extraHindiByCoord));
      const hinglishText = hindiText ? devanagariToHinglish(hindiText) : "";
      const hinglishSchwaLower = hinglishText
        ? hinglishText
            .split(" ")
            .filter((w) => w.length >= 5)
            .map(collapseHinglishSchwa)
            .join(" ")
        : "";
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
          ...(hindiText && ch.translationId !== "HINIRV" ? { hindiText } : {}),
        },
        bookId: book.id,
        apiBookId: book.apiId,
        testament: book.testament,
        bookOrder: book.order,
        chapter: ch.chapter,
        verseNumber: v.verse,
        wordsOfJesus: Boolean(v.wordsOfJesus),
        textLower: text.toLowerCase(),
        hindiLower: hindiText.toLowerCase(),
        hinglishLower: hinglishText,
        hinglishSchwaLower,
        refLower: `${ref} ${hiBook}`.toLowerCase(),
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

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileSynonymMatcher(term) {
  if (/^[\x00-\x7F]+$/.test(term)) {
    return new RegExp(`\\b${escapeRegExp(term)}\\b`);
  }
  return term;
}

export function buildQueryMatcher(rawQuery, matchMode = "all") {
  const parsedTokens = parseSearchQuery(rawQuery);
  const hinglishMeta = expandHinglishQuery(rawQuery);

  const exactPhrase =
    parsedTokens.phrases[0] ||
    (matchMode === "exact"
      ? String(rawQuery || "")
          .trim()
          .toLowerCase()
          .replace(/^"|"$/g, "")
          .replace(/\s+/g, " ")
      : "");

  const activeTermKeys = new Set();
  const compiledTerms = [];

  for (const [phraseKey, candidates] of hinglishMeta.termExpansions.entries()) {
    if (!phraseKey.includes(" ")) continue;
    activeTermKeys.add(phraseKey);
    const synonymMatchers = candidates.map((c) => compileSynonymMatcher(c));
    compiledTerms.push({
      rawTerm: phraseKey,
      normalizedHinglish: normalizeHinglishWord(phraseKey),
      hinglishBoundary: null,
      synonymMatchers,
    });
  }

  for (const rawTerm of parsedTokens.terms) {
    if (hinglishMeta.ignoredConnectors?.has(rawTerm)) continue;
    if ([...activeTermKeys].some((pk) => pk.split(" ").includes(rawTerm))) continue;

    const normalizedHinglish = normalizeHinglishWord(rawTerm);
    const expanded = hinglishMeta.termExpansions.get(rawTerm) || [rawTerm];
    const synonymMatchers = [];
    for (const candidate of expanded) {
      if (candidate === rawTerm || candidate === normalizedHinglish) continue;
      synonymMatchers.push(compileSynonymMatcher(candidate));
    }
    const schwaTerm =
      normalizedHinglish.length >= 5 ? collapseHinglishSchwa(normalizedHinglish) : "";
    compiledTerms.push({
      rawTerm,
      normalizedHinglish,
      hasHinglishConcept: synonymMatchers.length > 0,
      rawEnglishBoundary: /^[\x00-\x7F]+$/.test(rawTerm)
        ? new RegExp(`\\b${escapeRegExp(rawTerm)}\\b`)
        : null,
      schwaBoundary:
        schwaTerm.length >= 4 ? new RegExp(`\\b${escapeRegExp(schwaTerm)}\\b`) : null,
      hinglishBoundary:
        normalizedHinglish.length >= 2
          ? new RegExp(`\\b${escapeRegExp(normalizedHinglish)}`)
          : null,
      synonymMatchers,
    });
  }

  return {
    parsedTokens,
    hinglishMeta,
    exactPhrase,
    compiledTerms,
    matchMode,
  };
}

export function evaluateSearchCandidate(
  {
    textLower = "",
    hindiLower = "",
    hinglishLower = "",
    hinglishSchwaLower = "",
    refLower = "",
  },
  matcher
) {
  const { parsedTokens, exactPhrase, compiledTerms, matchMode } = matcher;

  for (const p of parsedTokens.phrases) {
    if (
      !textLower.includes(p) &&
      !hindiLower.includes(p) &&
      !hinglishLower.includes(normalizeHinglishWord(p)) &&
      !refLower.includes(p)
    ) {
      return 0;
    }
  }

  if (matchMode === "exact" && exactPhrase) {
    const hiNorm = normalizeHinglishWord(exactPhrase);
    const matched =
      textLower.includes(exactPhrase) ||
      hindiLower.includes(exactPhrase) ||
      (hiNorm && hinglishLower.includes(hiNorm)) ||
      refLower.includes(exactPhrase);
    if (!matched) return 0;
  }

  if (compiledTerms.length === 0) {
    return parsedTokens.phrases.length > 0 || (matchMode === "exact" && exactPhrase) ? 5 : 0;
  }

  let matchedCount = 0;
  let scoreBoost = 0;

  for (const t of compiledTerms) {
    const hitEnglishDirect =
      t.hasHinglishConcept && t.rawEnglishBoundary
        ? t.rawEnglishBoundary.test(textLower)
        : textLower.includes(t.rawTerm);
    const hitDirect =
      hitEnglishDirect ||
      hindiLower.includes(t.rawTerm) ||
      refLower.includes(t.rawTerm);

    let hitPhonetic = false;
    if (!hitDirect && hinglishLower) {
      hitPhonetic = t.hinglishBoundary
        ? t.hinglishBoundary.test(hinglishLower)
        : hinglishLower.includes(t.normalizedHinglish);
      if (!hitPhonetic && t.schwaBoundary && hinglishSchwaLower) {
        hitPhonetic = t.schwaBoundary.test(hinglishSchwaLower);
      }
    }

    let hitSynonym = false;
    if (!hitDirect && !hitPhonetic) {
      for (const sm of t.synonymMatchers) {
        if (typeof sm === "string") {
          if (hindiLower.includes(sm) || textLower.includes(sm)) {
            hitSynonym = true;
            break;
          }
        } else if (sm.test(textLower)) {
          hitSynonym = true;
          break;
        }
      }
    }

    if (hitDirect || hitPhonetic || hitSynonym) {
      matchedCount += 1;
      if (hitDirect) scoreBoost += 4;
      else if (hitPhonetic) scoreBoost += 3;
      else scoreBoost += 2;
    } else if (matchMode !== "any") {
      return 0;
    }
  }

  if (matchMode === "any" && matchedCount === 0) return 0;
  return matchedCount * 2 + scoreBoost;
}

export function matchesSearchTokens(haystack, parsedTokens, altHaystack = "") {
  const tokens = parsedTokens?.terms || [];
  const phrases = parsedTokens?.phrases || [];
  for (const phrase of phrases) {
    if (!haystack.includes(phrase) && !altHaystack.includes(phrase)) {
      return false;
    }
  }
  for (const term of tokens) {
    if (!haystack.includes(term) && !altHaystack.includes(term)) {
      return false;
    }
  }
  return phrases.length > 0 || tokens.length > 0;
}

/**
 * Execute keyword, exact quoted phrase, Hinglish/Hindi, book name, and reference search over an indexed corpus.
 */
export function searchIndexedCorpus(corpus, rawQuery, options = {}) {
  const query = String(rawQuery || "").trim();
  const {
    bookFilter = "all",
    testament = "all",
    wordsOfJesusOnly = false,
    matchMode = "all",
    limit = 40,
  } = options;

  if (!query) {
    return {
      query: "",
      referenceCoord: null,
      bookMatches: [],
      verseMatches: [],
      totalMatched: 0,
      isHinglishDetected: false,
      matchedConcepts: [],
      expandedHighlightTerms: [],
    };
  }

  const parsedFilterBook =
    bookFilter && bookFilter !== "all" ? resolveCanonicalBook(bookFilter) : null;
  const targetBookId = parsedFilterBook ? parsedFilterBook.id : "all";
  const targetTestament = testament === "old" || testament === "new" ? testament : "all";

  const matcher = buildQueryMatcher(query, matchMode);
  const { parsedTokens, hinglishMeta } = matcher;
  const fullPhrase =
    parsedTokens.phrases[0] ||
    (parsedTokens.terms.length > 1 ? parsedTokens.terms.join(" ") : "");

  const coord = normalizeScriptureCoordinate(query);
  const referenceCoord = coord.ok ? coord : null;

  const bookMatches =
    parsedTokens.phrases.length === 0 ? findMatchingBooksMultiLang(query, 6) : [];

  let singleWordRegex = null;
  if (parsedTokens.terms.length === 1 && parsedTokens.terms[0].length > 0) {
    singleWordRegex = new RegExp(`\\b${escapeRegExp(parsedTokens.terms[0])}\\b`);
  }

  const cleanBookQuery = query.toLowerCase().replace(/\./g, "").trim();
  const scored = [];
  if (parsedTokens.phrases.length > 0 || parsedTokens.terms.length > 0) {
    for (const item of corpus) {
      if (targetBookId !== "all" && item.bookId !== targetBookId) continue;
      if (targetTestament !== "all" && item.testament !== targetTestament) continue;
      if (wordsOfJesusOnly && !item.wordsOfJesus) continue;

      const baseScore = evaluateSearchCandidate(item, matcher);
      if (baseScore <= 0) continue;

      let score = baseScore;
      if (fullPhrase && item.textLower.includes(fullPhrase)) score += 6;
      if (singleWordRegex && singleWordRegex.test(item.textLower)) score += 3;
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
    isHinglishDetected: hinglishMeta.isHinglishDetected,
    matchedConcepts: hinglishMeta.matchedConcepts,
    expandedHighlightTerms: hinglishMeta.allHighlightTerms,
  };
}
