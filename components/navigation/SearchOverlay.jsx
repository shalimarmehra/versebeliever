"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Clock,
  Copy,
  Flame,
  Heart,
  HeartHandshake,
  Languages,
  Library,
  Loader2,
  NotebookPen,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { BIBLE_BOOKS } from "@/data/bibleBooks";
import { searchBibleCharacters } from "@/data/bibleCharacters";
import { buildPrayBackToJesusTemplate } from "@/data/jesusGloryData";
import { getHindiBookName } from "@/data/hindiBookNames";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { searchBibleRemote, searchScripture } from "@/lib/bible/bibleProvider";
import { findStudyGuideMatches, searchStudyEntries } from "@/lib/bible/studySearch";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { parseSearchQuery } from "@/lib/utils/verseKey";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { copyToClipboard } from "@/lib/utils/share";
import { useAppShell } from "@/components/shared/AppContext";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { useNotes } from "@/hooks/useNotes";
import { usePrayers } from "@/hooks/usePrayers";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { STORAGE_KEYS } from "@/lib/storage/localStorage";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";

const EMPTY_HISTORY = [];
const normalizeHistory = (candidate, fallback) =>
  Array.isArray(candidate) ? candidate : fallback;

const SUGGESTED_QUERIES = [
  "yeshu",
  "shanti",
  "matti 5:8",
  "prodigal",
  "yahweh yireh",
  "prem",
  "vishwas",
  '"still waters"',
  "Jn 3:16",
  "grace",
];

function HighlightedText({ text, query, extraTerms = [] }) {
  const { highlightTerms } = parseSearchQuery(query);
  const combined = Array.from(
    new Set([...highlightTerms, ...(Array.isArray(extraTerms) ? extraTerms : [])].filter((t) => t && t.length >= 2))
  );
  if (combined.length === 0 || !text) return text;

  const escaped = combined
    .slice(0, 14)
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

export default function SearchOverlay({ initialQuery = "", onClose }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const { bookmarks, isBookmarked, toggleBookmark } = useBookmarks();
  const { likedMoments, isLiked, toggleLike } = useMomentLikes();
  const { notes, getNotesForVerse } = useNotes();
  const { addPrayer } = usePrayers();
  const { history: recentPassages } = useReadingProgress();
  const { preferences } = useReadingPreferences();
  const { showToast } = useAppShell();

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxMeta = getTranslationMeta(activeTxId);
  const showHindiResults = preferences.showHindiEverywhere !== false;

  const [query, setQuery] = useState(initialQuery || "");
  const [scope, setScope] = useState("all"); // all | scripture | bookmarks | notes
  const [testament, setTestament] = useState("all"); // all | old | new
  const [bookFilter, setBookFilter] = useState("all");
  const [wordsOfJesusOnly, setWordsOfJesusOnly] = useState(false);
  const [matchMode, setMatchMode] = useState("all"); // all | any | exact
  const [showFiltersRow, setShowFiltersRow] = useState(true);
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

  const filteredDropdownBooks = useMemo(() => {
    if (testament === "all") return BIBLE_BOOKS;
    return BIBLE_BOOKS.filter((b) => b.testament === testament);
  }, [testament]);

  const syncResults = useMemo(
    () =>
      searchScripture(query, {
        translation: activeTxId,
        scope,
        bookFilter,
        testament,
        wordsOfJesusOnly,
        matchMode,
        bookmarks,
        notes,
        limit: 40,
      }),
    [activeTxId, bookFilter, bookmarks, matchMode, notes, query, scope, testament, wordsOfJesusOnly]
  );

  const searchSig = `${query.trim().toLowerCase()}:${activeTxId}:${bookFilter}:${testament}:${
    wordsOfJesusOnly ? 1 : 0
  }:${matchMode}:${preferences.dataSourceMode || "auto"}:${searchRetryNonce}`;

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
        testament,
        wordsOfJesusOnly,
        matchMode,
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
    }, 80);

    return () => {
      clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [
    activeTxId,
    bookFilter,
    matchMode,
    preferences.dataSourceMode,
    query,
    scope,
    searchSig,
    testament,
    wordsOfJesusOnly,
  ]);

  const results = useMemo(() => {
    const remote =
      remoteSearchState.signature === searchSig ? remoteSearchState.data : null;
    if (!remote) return syncResults;

    const mergedVerses = [];
    const seen = new Set();
    for (const v of [...(syncResults.verseMatches || []), ...(remote.verseMatches || [])]) {
      const k = v.canonicalKey || v.key;
      if (seen.has(k)) continue;
      seen.add(k);
      mergedVerses.push(v);
    }

    const seenBooks = new Set();
    const combinedBooks = [];
    for (const b of [...(syncResults.bookMatches || []), ...(remote.bookMatches || [])]) {
      if (b?.id && !seenBooks.has(b.id)) {
        seenBooks.add(b.id);
        combinedBooks.push(b);
      }
    }

    return {
      referenceMatch: remote.referenceMatch || syncResults.referenceMatch,
      bookMatches: combinedBooks,
      verseMatches:
        scope === "all" || scope === "scripture" ? mergedVerses.slice(0, 40) : [],
      totalMatched: Math.max(remote.totalMatched || 0, mergedVerses.length),
      bookmarkMatches: syncResults.bookmarkMatches,
      noteMatches: syncResults.noteMatches,
      isHinglishDetected: Boolean(remote.isHinglishDetected || syncResults.isHinglishDetected),
      matchedConcepts:
        remote.matchedConcepts?.length > 0
          ? remote.matchedConcepts
          : syncResults.matchedConcepts || [],
      expandedHighlightTerms: Array.from(
        new Set([
          ...(syncResults.expandedHighlightTerms || []),
          ...(remote.expandedHighlightTerms || []),
        ])
      ),
    };
  }, [remoteSearchState.data, remoteSearchState.signature, scope, searchSig, syncResults]);

  const characterMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || (scope !== "all" && scope !== "scripture" && scope !== "study")) return [];
    return searchBibleCharacters(trimmed).slice(0, 4);
  }, [query, scope]);

  const studyTabMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || (scope !== "all" && scope !== "study")) return [];
    return findStudyGuideMatches(trimmed);
  }, [query, scope]);

  const studyEntryMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed || (scope !== "all" && scope !== "study")) return [];
    return searchStudyEntries(trimmed, scope === "study" ? 20 : 6);
  }, [query, scope]);

  const flatNavigable = useMemo(() => {
    const list = [];
    if (results.referenceMatch && (scope === "all" || scope === "scripture")) {
      list.push({
        id: `ref:${results.referenceMatch.book.id}:${results.referenceMatch.chapter}:${results.referenceMatch.verse}`,
        bookId: results.referenceMatch.book.id,
        chapter: results.referenceMatch.chapter,
        verse: results.referenceMatch.verse,
      });
    }
    for (const st of studyEntryMatches) {
      list.push({ id: `study:${st.id}`, href: st.href });
    }
    for (const ch of characterMatches) {
      list.push({ id: `char:${ch.id}`, href: `/characters?focus=${ch.id}` });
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
  }, [characterMatches, results, scope, studyEntryMatches]);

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
      chapter: String(chapter || 1),
      verse: String(verse || 1),
    });
    router.push(`/read?${params.toString()}`);
  };

  const navigateToHref = (href) => {
    if (!href) return;
    persistQuery(query);
    onClose?.();
    router.push(href);
  };

  const hasQuery = query.trim().length > 0;
  const hasAdvancedFilter =
    testament !== "all" || bookFilter !== "all" || wordsOfJesusOnly || matchMode !== "all";
  const recentFourPassages = useMemo(() => recentPassages.slice(0, 4), [recentPassages]);

  const likedMatches = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed || (scope !== "all" && scope !== "bookmarks")) return [];
    const extra = results.expandedHighlightTerms || [];
    return likedMoments
      .filter((item) => {
        const hi = getHindiBookName(item.bookId)?.name || "";
        const hay = `${item.reference} ${hi} ${item.text || ""} ${item.categoryLabel || ""}`.toLowerCase();
        return hay.includes(trimmed) || extra.some((term) => hay.includes(term.toLowerCase()));
      })
      .slice(0, 8);
  }, [likedMoments, query, results.expandedHighlightTerms, scope]);

  const totalMatches =
    (results.referenceMatch && (scope === "all" || scope === "scripture") ? 1 : 0) +
    (scope === "all" || scope === "scripture" ? results.bookMatches.length : 0) +
    studyTabMatches.length +
    studyEntryMatches.length +
    characterMatches.length +
    likedMatches.length +
    results.verseMatches.length +
    results.bookmarkMatches.length +
    results.noteMatches.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch md:items-start justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6 md:pt-12 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Advanced Scripture Search (English, Hindi & Hinglish)"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl h-[100dvh] md:h-auto md:max-h-[88vh] flex flex-col rounded-none md:rounded-3xl vf-card overflow-hidden vf-animate-sheet md:vf-animate-pop">
        {/* Search Input Row */}
        <div className="flex items-center gap-2 border-b border-[var(--vf-border)] px-3.5 sm:px-5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 md:py-3.5 bg-[var(--vf-surface)]/45">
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
                setActiveResultIdx(
                  (idx) => (idx - 1 + flatNavigable.length) % flatNavigable.length
                );
              } else if (e.key === "Enter") {
                const target =
                  flatNavigable[clampedActiveIdx] ||
                  (results.referenceMatch && {
                    bookId: results.referenceMatch.book.id,
                    chapter: results.referenceMatch.chapter,
                    verse: results.referenceMatch.verse,
                  });
                if (target) {
                  e.preventDefault();
                  if (target.href) {
                    navigateToHref(target.href);
                  } else {
                    navigateToVerse(target.bookId, target.chapter, target.verse);
                  }
                }
              }
            }}
            placeholder="Verse, Hinglish (yeshu, shanti), study, or matti 5:8..."
            aria-label="Search Scripture in English, Hindi, or Hinglish"
            className="flex-1 min-w-0 min-h-[42px] bg-transparent text-base text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none"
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
            onClick={() => setShowFiltersRow((p) => !p)}
            aria-label="Toggle advanced search filters"
            aria-pressed={showFiltersRow}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
              showFiltersRow || hasAdvancedFilter
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 min-h-[36px] rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            <span className="md:hidden">Close</span>
            <span className="hidden md:inline">Esc</span>
          </button>
        </div>

        {/* Scope Bar */}
        <div className="border-b border-[var(--vf-border)] px-3.5 sm:px-5 py-2 bg-[var(--vf-bg)]/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar">
              {[
                { id: "all", label: "All" },
                { id: "scripture", label: "Verses" },
                { id: "study", label: "Study" },
                { id: "bookmarks", label: `Saved (${bookmarks.length})` },
                { id: "notes", label: `Notes (${notes.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={scope === tab.id}
                  onClick={() => setScope(tab.id)}
                  className={`min-h-[34px] shrink-0 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    scope === tab.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {hasAdvancedFilter && (
              <button
                type="button"
                onClick={() => {
                  setTestament("all");
                  setBookFilter("all");
                  setWordsOfJesusOnly(false);
                  setMatchMode("all");
                }}
                className="shrink-0 text-[11px] font-medium text-[var(--vf-gold)] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Advanced Search Controls */}
          {showFiltersRow && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {/* Testament Switch */}
              <div className="inline-flex rounded-xl bg-[var(--vf-surface)] p-0.5 border border-[var(--vf-border)]">
                {[
                  { id: "all", label: "All" },
                  { id: "old", label: "OT" },
                  { id: "new", label: "NT" },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={testament === t.id}
                    onClick={() => {
                      setTestament(t.id);
                      if (bookFilter !== "all") {
                        const cur = BIBLE_BOOKS.find((b) => b.id === bookFilter);
                        if (cur && t.id !== "all" && cur.testament !== t.id) {
                          setBookFilter("all");
                        }
                      }
                    }}
                    className={`min-h-[28px] rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
                      testament === t.id
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Match Mode Switch */}
              <button
                type="button"
                onClick={() =>
                  setMatchMode((m) => (m === "all" ? "exact" : m === "exact" ? "any" : "all"))
                }
                className={`inline-flex min-h-[30px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium transition-colors ${
                  matchMode !== "all"
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text-soft)]"
                }`}
              >
                <span>
                  {matchMode === "exact"
                    ? "Match: Exact Phrase"
                    : matchMode === "any"
                    ? "Match: Any Word"
                    : "Match: All Words"}
                </span>
              </button>

              {/* Red-Letter Filter */}
              <button
                type="button"
                aria-pressed={wordsOfJesusOnly}
                onClick={() => setWordsOfJesusOnly((p) => !p)}
                className={`inline-flex min-h-[30px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium transition-colors ${
                  wordsOfJesusOnly
                    ? "border-[var(--vf-crimson)]/50 bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text-soft)]"
                }`}
              >
                <Flame className="h-3 w-3" />
                <span>Words of Jesus</span>
              </button>

              {/* Book Filter Dropdown */}
              <select
                value={bookFilter}
                onChange={(e) => setBookFilter(e.target.value)}
                aria-label="Filter results by Bible book"
                className="flex-1 min-w-[125px] min-h-[32px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-base sm:text-[11px] text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              >
                <option value="all">
                  {testament === "old"
                    ? "All OT Books"
                    : testament === "new"
                    ? "All NT Books"
                    : "All 66 Books"}
                </option>
                {filteredDropdownBooks.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Results or Suggestions */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:pb-5 space-y-4">
          {!hasQuery ? (
            <>
              <div className="rounded-2xl border border-[var(--vf-gold)]/35 bg-[var(--vf-gold-soft)]/35 p-3.5 text-xs text-[var(--vf-text-soft)] leading-relaxed space-y-1">
                <p className="font-medium text-[var(--vf-text)] flex items-center gap-1.5">
                  <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                  <span>Instant Search: English · हिन्दी · Hinglish</span>
                </p>
                <p className="text-[11px] text-[var(--vf-muted)]">
                  Type Hinglish words (<strong className="text-[var(--vf-text)]">yeshu</strong>,{" "}
                  <strong className="text-[var(--vf-text)]">shanti</strong>,{" "}
                  <strong className="text-[var(--vf-text)]">vishwas</strong>,{" "}
                  <strong className="text-[var(--vf-text)]">parmeshwar ka prem</strong>), Hinglish
                  references (<strong className="text-[var(--vf-text)]">matti 5:8</strong>,{" "}
                  <strong className="text-[var(--vf-text)]">yuhanna 3 16</strong>,{" "}
                  <strong className="text-[var(--vf-text)]">bhajan 23</strong>), or{" "}
                  <strong className="text-[var(--vf-text)]">&ldquo;exact phrase&rdquo;</strong> in{" "}
                  {activeTxMeta?.abbreviation || "WEB"}.
                </p>
              </div>

              {recentFourPassages.length > 0 && (
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                    <BookOpen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                    Recently Read
                  </div>
                  <div className="flex flex-wrap gap-1.5">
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
                  <div className="flex flex-wrap gap-1.5">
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
                <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                  Try Hinglish, References &amp; Keywords
                </div>
                <div className="flex flex-wrap gap-1.5">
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
          ) : (
            <>
              {/* Hinglish Concept Feedback Banner */}
              {results.isHinglishDetected && results.matchedConcepts?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--vf-gold)]/40 bg-[var(--vf-gold-soft)]/35 px-3 py-2 text-[11px] text-[var(--vf-text)]">
                  <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
                  <span className="font-medium">Hinglish:</span>
                  {results.matchedConcepts.slice(0, 4).map((label) => (
                    <span
                      key={label}
                      className="rounded-full bg-[var(--vf-surface-elevated)] px-2 py-0.5 text-[11px] font-medium"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              )}

              {totalMatches === 0 ? (
                (scope === "all" || scope === "scripture") && remoteSearchState.loading ? (
                  <div className="py-10 flex flex-col items-center gap-2.5 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-[var(--vf-gold)]" />
                    <p className="text-xs text-[var(--vf-muted)]">
                      Searching all 66 books (EN, हिन्दी &amp; Hinglish)...
                    </p>
                  </div>
                ) : (
                  <div className="py-10 text-center space-y-2.5">
                    <p className="font-serif-display text-lg text-[var(--vf-text)]">
                      No matches found for &ldquo;{query}&rdquo;
                    </p>
                    <p className="text-xs text-[var(--vf-muted)] max-w-md mx-auto">
                      Try another Hinglish/English word (e.g. &ldquo;yeshu&rdquo;,
                      &ldquo;shanti&rdquo;, &ldquo;vishwas&rdquo;), loosen filters, or jump cleanly
                      to a reference like &ldquo;matti 5:8&rdquo; or &ldquo;Psalm 23&rdquo;.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {hasAdvancedFilter && (
                        <button
                          type="button"
                          onClick={() => {
                            setTestament("all");
                            setBookFilter("all");
                            setWordsOfJesusOnly(false);
                            setMatchMode("any");
                          }}
                          className="rounded-full bg-[var(--vf-forest)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-accent-text)]"
                        >
                          Broaden Search &amp; Clear Filters
                        </button>
                      )}
                      {remoteSearchState.error && (
                        <button
                          type="button"
                          onClick={() => setSearchRetryNonce((n) => n + 1)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                        >
                          Retry Full Search
                        </button>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <>
                  {/* Direct Reference Jump */}
                  {results.referenceMatch && (scope === "all" || scope === "scripture") && (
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
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] shrink-0">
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
                            Tap to open {results.referenceMatch.reference} in the continuous reader.
                          </p>
                        )}
                        {showHindiResults && (
                          <HindiCompanionBlock
                            bookId={results.referenceMatch.book.id}
                            chapter={results.referenceMatch.chapter}
                            verse={results.referenceMatch.verse}
                            primaryTranslationId={activeTxId}
                            showReference={false}
                            compact
                            className="mt-2"
                          />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Book Matches */}
                  {(scope === "all" || scope === "scripture") && results.bookMatches.length > 0 && (
                    <div>
                      <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] mb-2">
                        Books
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {results.bookMatches.map((book) => (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => navigateToVerse(book.id, 1, 1)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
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
                      <div className="flex flex-wrap gap-1.5">
                        {characterMatches.map((char) => (
                          <button
                            key={char.id}
                            type="button"
                            onClick={() => navigateToHref(`/characters?focus=${char.id}`)}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] transition-colors ${
                              activeNavId === `char:${char.id}`
                                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/80"
                                : "border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 hover:border-[var(--vf-gold)]"
                            }`}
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

                  {/* Study Guides, Names of the LORD & Ten Commandments */}
                  {(studyTabMatches.length > 0 || studyEntryMatches.length > 0) && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                          <Library className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                          <span>Study Library &amp; Foundations</span>
                        </h3>
                      </div>

                      {studyTabMatches.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {studyTabMatches.slice(0, 6).map((tab) => (
                            <button
                              key={tab.tabId}
                              type="button"
                              onClick={() =>
                                navigateToHref(
                                  `/study?tab=${tab.tabId}&q=${encodeURIComponent(query.trim())}`
                                )
                              }
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/80 px-3 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                            >
                              <span>{tab.label}</span>
                              <span className="rounded-full bg-[var(--vf-gold-soft)] px-1.5 py-0.5 text-[10px] text-[var(--vf-gold)] font-semibold">
                                {tab.count}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {studyEntryMatches.length > 0 && (
                        <div className="space-y-2">
                          {studyEntryMatches.map((entry) => {
                            const refLabel = entry.readSpec
                              ? formatVerseReference(entry.readSpec)
                              : null;
                            return (
                              <div
                                key={entry.id}
                                className={`rounded-2xl border p-3 transition-colors ${
                                  activeNavId === `study:${entry.id}`
                                    ? "border-[var(--vf-gold)] bg-[var(--vf-surface)]"
                                    : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] hover:border-[var(--vf-gold)]"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => navigateToHref(entry.href)}
                                    className="text-left min-w-0 flex-1 space-y-0.5"
                                  >
                                    <span className="inline-block rounded-full bg-[var(--vf-gold-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                                      {entry.category}
                                    </span>
                                    <p className="font-serif-display text-base font-medium text-[var(--vf-text)] leading-snug">
                                      <HighlightedText
                                        text={entry.title}
                                        query={query}
                                        extraTerms={results.expandedHighlightTerms}
                                      />
                                    </p>
                                    {entry.subtitle && (
                                      <p className="text-xs text-[var(--vf-text-soft)] line-clamp-2">
                                        {entry.subtitle}
                                      </p>
                                    )}
                                  </button>

                                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 shrink-0">
                                    {entry.readSpec?.bookId && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          navigateToVerse(
                                            entry.readSpec.bookId,
                                            entry.readSpec.chapter,
                                            entry.readSpec.verse || 1
                                          )
                                        }
                                        className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 px-2.5 py-1 text-[11px] font-medium text-[var(--vf-forest)] hover:border-[var(--vf-gold)]"
                                      >
                                        <BookOpen className="h-3 w-3" />
                                        <span>{refLabel || "Read"}</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => navigateToHref(entry.href)}
                                      className="inline-flex min-h-[30px] items-center gap-0.5 rounded-full bg-[var(--vf-forest-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]"
                                    >
                                      <span>Open</span>
                                      <ArrowUpRight className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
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
                                <HindiReferenceTag
                                  bookId={bm.bookId}
                                  chapter={bm.chapter}
                                  verse={bm.verse}
                                />
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
                            </div>
                            <p className="mt-1 font-scripture-newsreader text-sm text-[var(--vf-text)]">
                              <HighlightedText
                                text={bm.text}
                                query={query}
                                extraTerms={results.expandedHighlightTerms}
                              />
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
                                <HindiReferenceTag
                                  bookId={lk.bookId}
                                  chapter={lk.chapter}
                                  verse={lk.verse}
                                />
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
                            </div>
                            {lk.text && (
                              <p className="mt-1 font-scripture-newsreader text-sm text-[var(--vf-text)]">
                                <HighlightedText
                                  text={lk.text}
                                  query={query}
                                  extraTerms={results.expandedHighlightTerms}
                                />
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
                                  <HindiReferenceTag
                                    bookId={note.bookId}
                                    chapter={note.chapter}
                                    verse={note.verse}
                                  />
                                  {note.title ? ` — ${note.title}` : ""}
                                </span>
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
                            </div>
                            <p className="mt-1 text-sm text-[var(--vf-text-soft)]">
                              <HighlightedText
                                text={note.content}
                                query={query}
                                extraTerms={results.expandedHighlightTerms}
                              />
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Scripture Text Matches */}
                  {results.verseMatches.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                          Scripture Verses ({results.totalMatched || results.verseMatches.length}
                          {results.totalMatched > results.verseMatches.length
                            ? `, top ${results.verseMatches.length}`
                            : ""}
                          )
                        </h3>
                        {remoteSearchState.loading && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-muted)]">
                            <Loader2 className="h-3 w-3 animate-spin text-[var(--vf-gold)]" />
                            <span>Checking 66 books…</span>
                          </span>
                        )}
                      </div>
                      <div className="space-y-2.5">
                        {results.verseMatches.map((v) => {
                          const saved = isBookmarked(v.key);
                          const liked = isLiked(v);
                          const verseNotes = getNotesForVerse(v.key);
                          return (
                            <div
                              key={v.key}
                              className={`rounded-2xl border p-3.5 transition-colors ${
                                activeNavId === `verse:${v.key}`
                                  ? "border-[var(--vf-gold)] bg-[var(--vf-surface)]"
                                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] hover:border-[var(--vf-gold)]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => navigateToVerse(v.bookId, v.chapter, v.verse)}
                                  className="inline-flex flex-wrap items-center gap-1.5 text-left min-w-0 group"
                                >
                                  <span className="text-xs font-semibold tracking-wide text-[var(--vf-forest)] group-hover:underline">
                                    {v.reference}
                                  </span>
                                  <HindiReferenceTag
                                    bookId={v.bookId}
                                    chapter={v.chapter}
                                    verse={v.verse}
                                    className="text-xs"
                                  />
                                  {v.wordsOfJesus && (
                                    <span className="rounded-full bg-[var(--vf-crimson-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--vf-crimson)]">
                                      Jesus&apos; Words
                                    </span>
                                  )}
                                  {verseNotes.length > 0 && (
                                    <span className="rounded-full bg-[var(--vf-sage-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--vf-sage)]">
                                      {verseNotes.length} {verseNotes.length === 1 ? "Note" : "Notes"}
                                    </span>
                                  )}
                                </button>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    aria-pressed={saved}
                                    aria-label={saved ? `Remove ${v.reference}` : `Save ${v.reference}`}
                                    onClick={() => {
                                      const nowSaved = toggleBookmark(v, {
                                        collectionId: "favorites",
                                      });
                                      showToast(
                                        nowSaved ? `Saved ${v.reference}` : "Bookmark removed"
                                      );
                                    }}
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                                      saved
                                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                                    }`}
                                  >
                                    <Bookmark
                                      className="h-3.5 w-3.5"
                                      fill={saved ? "currentColor" : "none"}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    aria-pressed={liked}
                                    aria-label={liked ? `Unlike ${v.reference}` : `Like ${v.reference}`}
                                    onClick={() => {
                                      const res = toggleLike(v);
                                      showToast(
                                        res.liked ? `Liked ${v.reference}` : "Removed from Liked Moments"
                                      );
                                    }}
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                                      liked
                                        ? "border-[var(--vf-crimson)] bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]"
                                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-crimson)]"
                                    }`}
                                  >
                                    <Heart
                                      className="h-3.5 w-3.5"
                                      fill={liked ? "currentColor" : "none"}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    title={`Pray ${v.reference}`}
                                    aria-label={`Save prayer from ${v.reference}`}
                                    onClick={() => {
                                      addPrayer({
                                        ...buildPrayBackToJesusTemplate({
                                          reference: v.reference,
                                          text: v.text,
                                          jesusTitle: "Lord Jesus Christ",
                                        }),
                                        bookId: v.bookId,
                                        chapter: v.chapter,
                                        verse: v.verse,
                                      });
                                      showToast(`Saved prayer from ${v.reference}`);
                                    }}
                                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:border-[var(--vf-gold)] hover:text-[var(--vf-gold)]"
                                  >
                                    <HeartHandshake className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Copy ${v.reference}`}
                                    onClick={async () => {
                                      const copyBody = v.hindiText
                                        ? `"${v.text}" — ${v.reference}\n"${v.hindiText}"`
                                        : `"${v.text}" — ${v.reference}`;
                                      await copyToClipboard(copyBody);
                                      showToast(`Copied ${v.reference}`);
                                    }}
                                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Open ${v.reference} in chapter`}
                                    onClick={() => navigateToVerse(v.bookId, v.chapter, v.verse)}
                                    className="flex h-7 items-center gap-0.5 rounded-full bg-[var(--vf-forest-soft)] px-2.5 text-[11px] font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]"
                                  >
                                    <span>Read</span>
                                    <ArrowUpRight className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => navigateToVerse(v.bookId, v.chapter, v.verse)}
                                className="w-full text-left mt-1.5"
                              >
                                <p className="font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
                                  <HighlightedText
                                    text={v.text}
                                    query={query}
                                    extraTerms={results.expandedHighlightTerms}
                                  />
                                </p>
                                {showHindiResults && v.hindiText && (
                                  <p
                                    lang="hi"
                                    className="mt-1.5 border-l-2 border-[var(--vf-gold)]/40 pl-2.5 font-scripture-hindi text-sm leading-relaxed text-[var(--vf-text-soft)]"
                                  >
                                    <HighlightedText
                                      text={v.hindiText}
                                      query={query}
                                      extraTerms={results.expandedHighlightTerms}
                                    />
                                  </p>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
