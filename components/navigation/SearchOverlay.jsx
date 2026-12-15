"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Clock,
  Heart,
  Loader2,
  NotebookPen,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { searchBibleCharacters } from "@/data/bibleCharacters";
import { getHindiBookName } from "@/data/hindiBookNames";
import { HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { searchBibleRemote, searchScripture } from "@/lib/bible/bibleProvider";
import { parseSearchQuery } from "@/lib/utils/verseKey";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { useNotes } from "@/hooks/useNotes";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";

const EMPTY_HISTORY = [];
const normalizeHistory = (candidate, fallback) =>
  Array.isArray(candidate) ? candidate : fallback;

const SUGGESTED_QUERIES = [
  "\"still waters\"",
  "Jn 3:16",
  "peace",
  "shepherd",
  "Psalm 23",
  "\"fear not\"",
  "faith",
  "grace",
];

function HighlightedText({ text, query }) {
  const { highlightTerms } = parseSearchQuery(query);
  if (highlightTerms.length === 0 || !text) return text;

  const escaped = highlightTerms
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = String(text).split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded bg-[var(--vf-gold-soft)] px-0.5 text-[var(--vf-text)] font-medium"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export default function SearchOverlay({ onClose }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const { bookmarks } = useBookmarks();
  const { likedMoments } = useMomentLikes();
  const { notes } = useNotes();
  const { history: recentPassages } = useReadingProgress();
  const { preferences } = useReadingPreferences();

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxMeta = getTranslationMeta(activeTxId);

  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all"); // all | scripture | bookmarks | notes
  const [bookFilter, setBookFilter] = useState("all");
  const [activeResultIdx, setActiveResultIdx] = useState(0);
  const [remoteSearchState, setRemoteSearchState] = useState({
    loading: false,
    error: "",
    signature: "",
    data: null,
  });
  const [searchRetryNonce, setSearchRetryNonce] = useState(0);
  const [history, setHistory] = useLocalStorageValue(
    STORAGE_KEYS.SEARCH_HISTORY,
    EMPTY_HISTORY,
    normalizeHistory
  );

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, []);

  const persistQuery = (q) => {
    const trimmed = String(q || "").trim();
    if (!trimmed) return;
    setHistory((prev) =>
      [trimmed, ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 8)
    );
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const localResults = useMemo(
    () =>
      searchScripture(query, {
        translation: activeTxId,
        scope,
        bookFilter,
        bookmarks,
        notes,
        limit: 40,
      }),
    [activeTxId, bookFilter, bookmarks, notes, query, scope]
  );

  const searchSig = `${query.trim().toLowerCase()}:${activeTxId}:${bookFilter}:${preferences.dataSourceMode || "auto"}:${searchRetryNonce}`;

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || (scope !== "all" && scope !== "scripture")) {
      return undefined;
    }

    const controller = new AbortController();
    const debounceTimer = setTimeout(async () => {
      setRemoteSearchState((prev) => ({ ...prev, loading: true, error: "" }));
      const res = await searchBibleRemote(trimmed, {
        translation: activeTxId,
        bookFilter,
        limit: 40,
        sourceMode: preferences.dataSourceMode || "auto",
        signal: controller.signal,
      });
      if (controller.signal.aborted || res?.aborted) return;
      if (res?.ok) {
        setRemoteSearchState({
          loading: false,
          error: "",
          signature: searchSig,
          data: res,
        });
      } else {
        setRemoteSearchState({
          loading: false,
          error: res?.error || "",
          signature: searchSig,
          data: null,
        });
      }
    }, 140);

    return () => {
      clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [activeTxId, bookFilter, preferences.dataSourceMode, query, scope, searchSig]);

  const results = useMemo(() => {
    const remote =
      remoteSearchState.signature === searchSig ? remoteSearchState.data : null;
    if (!remote) return localResults;

    const mergedVerses = [];
    const seen = new Set();
    for (const v of [...(localResults.verseMatches || []), ...(remote.verseMatches || [])]) {
      const k = v.canonicalKey || v.key;
      if (seen.has(k)) continue;
      seen.add(k);
      mergedVerses.push(v);
    }

    const trimmed = query.trim().toLowerCase();
    const hindiBookHits = trimmed
      ? BIBLE_BOOKS.filter((b) => {
          const hi = getHindiBookName(b.id);
          return hi?.name && hi.name.toLowerCase().includes(trimmed);
        })
      : [];
    const seenBooks = new Set();
    const combinedBooks = [];
    for (const b of [...(localResults.bookMatches || []), ...hindiBookHits, ...(remote?.bookMatches || [])]) {
      if (b?.id && !seenBooks.has(b.id)) {
        seenBooks.add(b.id);
        combinedBooks.push(b);
      }
    }

    return {
      referenceMatch: remote?.referenceMatch || localResults.referenceMatch,
      bookMatches: combinedBooks,
      verseMatches:
        scope === "all" || scope === "scripture"
          ? (remote ? mergedVerses : localResults.verseMatches || []).slice(0, 40)
          : [],
      totalMatched: remote?.totalMatched || mergedVerses.length,
      bookmarkMatches: localResults.bookmarkMatches,
      noteMatches: localResults.noteMatches,
    };
  }, [localResults, query, remoteSearchState.data, remoteSearchState.signature, scope, searchSig]);

  const flatNavigable = useMemo(() => {
    const list = [];
    if (results.referenceMatch) {
      list.push({
        id: `ref:${results.referenceMatch.book.id}:${results.referenceMatch.chapter}:${results.referenceMatch.verse}`,
        bookId: results.referenceMatch.book.id,
        chapter: results.referenceMatch.chapter,
        verse: results.referenceMatch.verse,
      });
    }
    for (const bm of results.bookmarkMatches) {
      list.push({
        id: `bm:${bm.id}`,
        bookId: bm.bookId,
        chapter: bm.chapter,
        verse: bm.verse,
      });
    }
    for (const note of results.noteMatches) {
      list.push({
        id: `note:${note.id}`,
        bookId: note.bookId,
        chapter: note.chapter,
        verse: note.verse,
      });
    }
    for (const v of results.verseMatches) {
      list.push({
        id: `verse:${v.key}`,
        bookId: v.bookId,
        chapter: v.chapter,
        verse: v.verse,
      });
    }
    return list;
  }, [results]);

  const clampedActiveIdx =
    flatNavigable.length > 0
      ? Math.min(Math.max(activeResultIdx, 0), flatNavigable.length - 1)
      : 0;
  const activeNavId = flatNavigable[clampedActiveIdx]?.id || null;

  const navigateToVerse = (bookId, chapter, verse = 1) => {
    persistQuery(query);
    onClose?.();
    const params = new URLSearchParams({
      book: bookId,
      chapter: String(chapter),
      verse: String(verse),
    });
    router.push(`/read?${params.toString()}`);
  };

  const hasQuery = query.trim().length > 0;
  const recentFourPassages = useMemo(() => recentPassages.slice(0, 4), [recentPassages]);
  const characterMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || (scope !== "all" && scope !== "scripture")) return [];
    return searchBibleCharacters(trimmed).slice(0, 4);
  }, [query, scope]);

  const likedMatches = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed || (scope !== "all" && scope !== "bookmarks")) return [];
    return likedMoments
      .filter((item) => {
        const hi = getHindiBookName(item.bookId)?.name || "";
        return `${item.reference} ${hi} ${item.text || ""} ${item.categoryLabel || ""}`
          .toLowerCase()
          .includes(trimmed);
      })
      .slice(0, 8);
  }, [likedMoments, query, scope]);

  const totalMatches =
    (results.referenceMatch ? 1 : 0) +
    results.bookMatches.length +
    characterMatches.length +
    likedMatches.length +
    results.verseMatches.length +
    results.bookmarkMatches.length +
    results.noteMatches.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch md:items-start justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6 md:pt-16 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Search Scripture, Bookmarks, and Notes"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl h-[100dvh] md:h-auto md:max-h-[85vh] flex flex-col rounded-none md:rounded-3xl vf-card overflow-hidden vf-animate-sheet md:vf-animate-pop">
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 border-b border-[var(--vf-border)] px-4 sm:px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3.5 md:py-3.5 bg-[var(--vf-surface)]/45">
          <Search className="h-5 w-5 text-[var(--vf-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveResultIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && flatNavigable.length > 0) {
                e.preventDefault();
                setActiveResultIdx((idx) => (idx + 1) % flatNavigable.length);
              } else if (e.key === "ArrowUp" && flatNavigable.length > 0) {
                e.preventDefault();
                setActiveResultIdx((idx) => (idx - 1 + flatNavigable.length) % flatNavigable.length);
              } else if (e.key === "Enter") {
                const target = flatNavigable[clampedActiveIdx] || (results.referenceMatch && {
                  bookId: results.referenceMatch.book.id,
                  chapter: results.referenceMatch.chapter,
                  verse: results.referenceMatch.verse,
                });
                if (target) {
                  e.preventDefault();
                  navigateToVerse(target.bookId, target.chapter, target.verse);
                }
              }
            }}
            placeholder='Keywords, "exact phrase", or Jn 3:16...'
            aria-label="Search Scripture"
            className="flex-1 min-w-0 min-h-[40px] bg-transparent text-base text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 min-h-[36px] rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            <span className="md:hidden">Cancel</span>
            <span className="hidden md:inline">Esc</span>
          </button>
        </div>

        {/* Scope & Book Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-[var(--vf-border)] px-4 sm:px-5 py-2.5 bg-[var(--vf-bg)]/50">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {[
              { id: "all", label: "All" },
              { id: "scripture", label: "Scripture" },
              { id: "bookmarks", label: `Bookmarks (${bookmarks.length})` },
              { id: "notes", label: `Notes (${notes.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={scope === tab.id}
                onClick={() => setScope(tab.id)}
                className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  scope === tab.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            aria-label="Filter results by Bible book"
            className="w-full sm:w-auto min-h-[40px] sm:min-h-[34px] rounded-xl sm:rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-base sm:text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
          >
            <option value="all">All Books</option>
            {BIBLE_BOOKS.map((book) => (
              <option key={book.id} value={book.id}>
                {book.name}
              </option>
            ))}
          </select>
        </div>

        {/* Results or Suggestions */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:pb-5 space-y-5">
          {!hasQuery ? (
            <>
              <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3.5 text-xs text-[var(--vf-muted)] leading-relaxed">
                Search keywords, <span className="font-medium text-[var(--vf-text)]">&ldquo;exact phrases&rdquo;</span>, abbreviations like <span className="font-medium text-[var(--vf-text)]">Jn 3:16</span> or <span className="font-medium text-[var(--vf-text)]">Ps 23</span>, your saved bookmarks, and notes across all 66 books in{" "}
                <span className="font-medium text-[var(--vf-text)]">
                  {activeTxMeta?.name || "World English Bible"} ({activeTxMeta?.abbreviation || "WEB"})
                </span>.
              </div>

              {recentFourPassages.length > 0 && (
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    <BookOpen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                    Recently Read
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentFourPassages.map((item) => (
                      <button
                        key={`${item.bookId}-${item.chapter}`}
                        type="button"
                        onClick={() => navigateToVerse(item.bookId, item.chapter, item.verse || 1)}
                        className="min-h-[36px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        {item.reference}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {history.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      Recent Searches
                    </span>
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="inline-flex items-center gap-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {history.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setQuery(item)}
                        className="min-h-[36px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2.5">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                  Suggested Searches
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_QUERIES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setQuery(s)}
                      className="min-h-[36px] rounded-full bg-[var(--vf-surface)] px-3.5 py-1.5 text-xs text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-gold-soft)] transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : totalMatches === 0 ? (
            remoteSearchState.loading ? (
              <div className="py-10 flex flex-col items-center gap-2.5 text-center">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--vf-gold)]" />
                <p className="text-xs text-[var(--vf-muted)]">
                  Searching Scripture across all 66 books...
                </p>
              </div>
            ) : (
            <div className="py-10 text-center space-y-2">
              <p className="font-serif-display text-lg text-[var(--vf-text)]">
                No matches found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[var(--vf-muted)] max-w-md mx-auto">
                Try a different keyword, a shorter phrase, or jump to a Bible reference like
                &ldquo;Psalm 23&rdquo;, &ldquo;John 3:16&rdquo;, or &ldquo;Philippians 4&rdquo;.
              </p>
              {remoteSearchState.error && (
                <button
                  type="button"
                  onClick={() => setSearchRetryNonce((n) => n + 1)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                >
                  Retry Full Search
                </button>
              )}
            </div>
            )
          ) : (
            <>
              {/* Direct Reference Jump */}
              {results.referenceMatch && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Direct Reference
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      navigateToVerse(
                        results.referenceMatch.book.id,
                        results.referenceMatch.chapter,
                        results.referenceMatch.verse
                      )
                    }
                    className={`w-full text-left rounded-2xl border p-4 transition-all group ${
                      activeNavId ===
                      `ref:${results.referenceMatch.book.id}:${results.referenceMatch.chapter}:${results.referenceMatch.verse}`
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/70"
                        : "border-[var(--vf-gold)]/50 bg-[var(--vf-gold-soft)]/50 hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                        {results.referenceMatch.reference}
                        <HindiReferenceTag
                          bookId={results.referenceMatch.book.id}
                          chapter={results.referenceMatch.chapter}
                          verse={results.referenceMatch.verse}
                          className="text-sm font-normal"
                        />
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)]">
                        {results.referenceMatch.inSample ? "Open Passage" : "Open Chapter"}
                        <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                    {results.referenceMatch.previewText ? (
                      <p className="mt-1.5 font-scripture-newsreader text-sm text-[var(--vf-text-soft)] line-clamp-2">
                        {results.referenceMatch.previewText}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[var(--vf-muted)]">
                        Click to open {results.referenceMatch.reference} in the continuous reader.
                      </p>
                    )}
                  </button>
                </div>
              )}

              {/* Book Matches */}
              {results.bookMatches.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Books
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {results.bookMatches.map((book) => (
                      <button
                        key={book.id}
                        type="button"
                        onClick={() => navigateToVerse(book.id, 1, 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                        <span>{book.name}</span>
                        <HindiReferenceTag bookId={book.id} prefix="· " className="text-[11px]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bible Character Matches */}
              {characterMatches.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Bible Characters ({characterMatches.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {characterMatches.map((char) => (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          persistQuery(query);
                          onClose?.();
                          router.push(`/characters?focus=${char.id}`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <Users className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                        <span>{char.name}</span>
                        <span className="text-[10px] text-[var(--vf-muted)]">
                          ({char.nameMeaning.split("/")[0].trim()})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bookmark Matches */}
              {results.bookmarkMatches.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Saved Bookmarks ({results.bookmarkMatches.length})
                  </h3>
                  <div className="space-y-2">
                    {results.bookmarkMatches.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => navigateToVerse(bm.bookId, bm.chapter, bm.verse)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition-colors ${
                          activeNavId === `bm:${bm.id}`
                            ? "border-[var(--vf-gold)] bg-[var(--vf-surface)]"
                            : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] hover:border-[var(--vf-gold)]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-medium text-[var(--vf-gold)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Bookmark className="h-3.5 w-3.5" />
                            <span>{bm.reference}</span>
                            <HindiReferenceTag bookId={bm.bookId} chapter={bm.chapter} verse={bm.verse} />
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
                        </div>
                        <p className="mt-1 font-scripture-newsreader text-sm text-[var(--vf-text)]">
                          <HighlightedText text={bm.text} query={query} />
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Liked Moments Matches */}
              {likedMatches.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Liked Moments ({likedMatches.length})
                  </h3>
                  <div className="space-y-2">
                    {likedMatches.map((lk) => (
                      <button
                        key={lk.id}
                        type="button"
                        onClick={() => navigateToVerse(lk.bookId, lk.chapter, lk.verse)}
                        className="w-full text-left rounded-2xl border border-[var(--vf-crimson)]/30 bg-[var(--vf-surface-elevated)] p-3.5 transition-colors hover:border-[var(--vf-gold)]"
                      >
                        <div className="flex items-center justify-between text-xs font-medium text-[var(--vf-crimson)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Heart className="h-3.5 w-3.5" fill="currentColor" />
                            <span>{lk.reference}</span>
                            <HindiReferenceTag bookId={lk.bookId} chapter={lk.chapter} verse={lk.verse} />
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
                        </div>
                        {lk.text && (
                          <p className="mt-1 font-scripture-newsreader text-sm text-[var(--vf-text)]">
                            <HighlightedText text={lk.text} query={query} />
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Note Matches */}
              {results.noteMatches.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Personal Notes ({results.noteMatches.length})
                  </h3>
                  <div className="space-y-2">
                    {results.noteMatches.map((note) => (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => navigateToVerse(note.bookId, note.chapter, note.verse)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition-colors ${
                          activeNavId === `note:${note.id}`
                            ? "border-[var(--vf-gold)] bg-[var(--vf-surface)]"
                            : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] hover:border-[var(--vf-gold)]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-medium text-[var(--vf-sage)]">
                          <span className="inline-flex items-center gap-1.5">
                            <NotebookPen className="h-3.5 w-3.5" />
                            <span>
                              {note.reference}
                              <HindiReferenceTag bookId={note.bookId} chapter={note.chapter} verse={note.verse} />
                              {note.title ? ` — ${note.title}` : ""}
                            </span>
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
                        </div>
                        <p className="mt-1 text-sm text-[var(--vf-text-soft)]">
                          <HighlightedText text={note.content} query={query} />
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Scripture Text Matches */}
              {results.verseMatches.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    Scripture Verses ({results.verseMatches.length})
                  </h3>
                  <div className="space-y-2">
                    {results.verseMatches.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => navigateToVerse(v.bookId, v.chapter, v.verse)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition-colors group ${
                          activeNavId === `verse:${v.key}`
                            ? "border-[var(--vf-gold)] bg-[var(--vf-surface)]"
                            : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] hover:border-[var(--vf-gold)]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold tracking-wide text-[var(--vf-forest)]">
                            {v.reference}
                            <HindiReferenceTag bookId={v.bookId} chapter={v.chapter} verse={v.verse} />
                          </span>
                          <span className="text-[11px] text-[var(--vf-muted)] inline-flex items-center gap-1">
                            {v.translation}
                            <ArrowUpRight className="h-3 w-3 opacity-60 md:opacity-0 md:group-hover:opacity-100 transition-opacity" />
                          </span>
                        </div>
                        <p className="mt-1.5 font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
                          <HighlightedText text={v.text} query={query} />
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
