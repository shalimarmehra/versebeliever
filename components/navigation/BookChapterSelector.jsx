"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Heart,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { BIBLE_BOOKS, getBookById } from "@/data/bibleBooks";
import { getHindiBookName } from "@/data/hindiBookNames";
import { findMatchingBooksMultiLang } from "@/lib/bible/hinglishSearch";
import { getOfflineCacheStats, isChapterInSample } from "@/lib/bible/bibleProvider";
import { useReadingProgress } from "@/hooks/useReadingProgress";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useAppShell } from "@/components/shared/AppContext";

export default function BookChapterSelector({
  initialBookId = "john",
  initialChapter = 1,
  onClose,
}) {
  const router = useRouter();
  const { history, favoriteBooks, toggleFavoriteBook, isChapterCompleted } =
    useReadingProgress();
  const { preferences } = useReadingPreferences();
  const { isOnline, openSearch } = useAppShell();

  const [testament, setTestament] = useState(() => {
    const b = getBookById(initialBookId);
    return b?.testament || "all";
  });
  const [query, setQuery] = useState("");
  const [selectedBookId, setSelectedBookId] = useState(initialBookId || "john");
  const [selectedChapter, setSelectedChapter] = useState(initialChapter || 1);
  const [jumpVerse, setJumpVerse] = useState("");
  const [onlySample, setOnlySample] = useState(false);
  const [mobileStep, setMobileStep] = useState("books");
  const [cachedCoords, setCachedCoords] = useState(() => new Set());
  const filterInputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => filterInputRef.current?.focus(), 40);
    let cancelled = false;
    getOfflineCacheStats().then((report) => {
      if (!cancelled && Array.isArray(report?.cachedChapterCoords)) {
        setCachedCoords(new Set(report.cachedChapterCoords));
      }
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const selectedBook = useMemo(
    () => getBookById(selectedBookId) || BIBLE_BOOKS[0],
    [selectedBookId]
  );

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const multiMatchedIds = q ? new Set(findMatchingBooksMultiLang(q, 66).map((b) => b.id)) : null;

    return BIBLE_BOOKS.filter((book) => {
      if (testament !== "all" && book.testament !== testament) return false;
      if (onlySample) {
        let hasAny = false;
        for (let ch = 1; ch <= book.chapters; ch += 1) {
          if (isChapterInSample(book.id, ch)) {
            hasAny = true;
            break;
          }
        }
        if (!hasAny) return false;
      }
      if (!q) return true;
      const hiName = getHindiBookName(book.id)?.name || "";
      return (
        multiMatchedIds?.has(book.id) ||
        book.name.toLowerCase().includes(q) ||
        hiName.toLowerCase().includes(q) ||
        book.shortName.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q)
      );
    });
  }, [onlySample, query, testament]);

  const favoriteBookObjects = useMemo(
    () => favoriteBooks.map((id) => getBookById(id)).filter(Boolean),
    [favoriteBooks]
  );

  const recentChapters = useMemo(() => history.slice(0, 6), [history]);

  const navigateTo = (bookId, chapter, verse) => {
    const params = new URLSearchParams({
      book: bookId,
      chapter: String(chapter || 1),
    });
    if (verse && Number(verse) > 0) {
      params.set("verse", String(Number(verse)));
    }
    onClose?.();
    router.push(`/read?${params.toString()}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Bible Book and Chapter Selector"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-4xl h-[92dvh] md:h-auto md:max-h-[85vh] flex flex-col rounded-t-3xl md:rounded-3xl vf-card overflow-hidden vf-animate-sheet md:vf-animate-pop">
        {/* Mobile sheet drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden bg-[var(--vf-surface)]/55">
          <span className="h-1 w-10 rounded-full bg-[var(--vf-border-strong)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--vf-border)] px-4 sm:px-5 py-3.5 md:py-4 bg-[var(--vf-surface)]/55">
          <div className="min-w-0">
            <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)] truncate">
              Scripture Navigator
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5 truncate">
              <span className="md:hidden">
                {mobileStep === "books"
                  ? "Step 1 of 2 · Choose a book"
                  : `Step 2 of 2 · ${selectedBook.name} chapters`}
              </span>
              <span className="hidden md:inline">
                Select Book → Chapter → Optional Verse
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close selector"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile Two-Step Switcher */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-[var(--vf-border)] bg-[var(--vf-surface)]/35 px-4 py-2 md:hidden">
          <button
            type="button"
            aria-pressed={mobileStep === "books"}
            onClick={() => setMobileStep("books")}
            className={`min-h-[38px] rounded-xl px-3 text-xs font-medium transition-colors ${
              mobileStep === "books"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                : "bg-[var(--vf-bg)]/70 text-[var(--vf-text-soft)]"
            }`}
          >
            Books (66)
          </button>
          <button
            type="button"
            aria-pressed={mobileStep === "chapters"}
            onClick={() => setMobileStep("chapters")}
            className={`min-h-[38px] rounded-xl px-3 text-xs font-medium truncate transition-colors ${
              mobileStep === "chapters"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                : "bg-[var(--vf-bg)]/70 text-[var(--vf-text-soft)]"
            }`}
          >
            {selectedBook.shortName} · {selectedBook.chapters} Ch
          </button>
        </div>

        {/* Quick Favorites & Recently Read Strip */}
        {(recentChapters.length > 0 || favoriteBookObjects.length > 0) && (
          <div
            className={`border-b border-[var(--vf-border)] px-4 sm:px-5 py-2.5 bg-[var(--vf-bg)]/60 flex-col gap-2 ${
              mobileStep === "books" ? "flex" : "hidden md:flex"
            }`}
          >
            {recentChapters.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] shrink-0">
                  <Clock className="h-3 w-3" />
                  Recent:
                </span>
                {recentChapters.map((item) => (
                  <button
                    key={`${item.bookId}-${item.chapter}`}
                    type="button"
                    onClick={() => navigateTo(item.bookId, item.chapter, item.verse)}
                    className="shrink-0 min-h-[34px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1 text-xs text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                  >
                    {item.bookName} {item.chapter}
                  </button>
                ))}
              </div>
            )}

            {favoriteBookObjects.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[var(--vf-muted)] shrink-0">
                  <Heart className="h-3 w-3 text-[var(--vf-gold)]" />
                  Favorites:
                </span>
                {favoriteBookObjects.map((book) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => {
                      setSelectedBookId(book.id);
                      setSelectedChapter(1);
                      setMobileStep("chapters");
                    }}
                    className={`shrink-0 min-h-[34px] rounded-full px-3 py-1 text-xs transition-colors ${
                      selectedBookId === book.id
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "bg-[var(--vf-surface)] text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {book.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        <div
          className={`flex-wrap items-center gap-2.5 border-b border-[var(--vf-border)] px-4 sm:px-5 py-3 ${
            mobileStep === "books" ? "flex" : "hidden md:flex"
          }`}
        >
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--vf-muted)]" />
            <input
              ref={filterInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter book (English, Hindi, or Hinglish e.g. yuhanna, matti)..."
              aria-label="Filter Bible books"
              className="w-full min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] pl-9 pr-9 py-2 text-base sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear book filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 w-full sm:w-auto sm:flex items-center rounded-xl bg-[var(--vf-surface)] p-1 border border-[var(--vf-border)]">
            {[
              { id: "all", label: "All (66)", mobileLabel: "All (66)" },
              { id: "old", label: "Old Testament", mobileLabel: "Old Test." },
              { id: "new", label: "New Testament", mobileLabel: "New Test." },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={testament === tab.id}
                onClick={() => setTestament(tab.id)}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  testament === tab.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={onlySample}
            onClick={() => setOnlySample((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
              onlySample
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Offline Cached / Sample</span>
          </button>
        </div>

        {/* Two-column Book -> Chapter Selector */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Books List */}
          <div
            className={`md:col-span-5 md:border-r border-[var(--vf-border)] overflow-y-auto p-3 space-y-1 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-3 ${
              mobileStep === "books" ? "block" : "hidden md:block"
            }`}
          >
            {filteredBooks.length === 0 ? (
              <div className="px-3 py-6 text-center space-y-3">
                <p className="text-sm text-[var(--vf-muted)]">
                  No books match &ldquo;{query}&rdquo;.
                </p>
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const qText = query.trim();
                      onClose?.();
                      openSearch(qText);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] px-4 py-2 text-xs font-medium text-[var(--vf-accent-text)] hover:opacity-95 transition-opacity"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Search verses for &ldquo;{query.trim()}&rdquo;</span>
                  </button>
                )}
              </div>
            ) : (
              filteredBooks.map((book) => {
                const isSelected = book.id === selectedBook.id;
                const isFav = favoriteBooks.includes(book.id);

                return (
                  <div
                    key={book.id}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 min-h-[50px] transition-colors ${
                      isSelected
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "hover:bg-[var(--vf-surface)] text-[var(--vf-text)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBookId(book.id);
                        setSelectedChapter(1);
                        setMobileStep("chapters");
                      }}
                      className="flex-1 flex items-center justify-between text-left pr-2 min-h-[38px]"
                    >
                      <div>
                        <span className="text-sm font-medium block">
                          {book.name}
                          {preferences.showHindiEverywhere !== false &&
                            getHindiBookName(book.id)?.name && (
                              <span
                                lang="hi"
                                className={`ml-1.5 font-scripture-hindi text-xs font-normal ${
                                  isSelected ? "opacity-90" : "text-[var(--vf-gold)]"
                                }`}
                              >
                                · {getHindiBookName(book.id).name}
                              </span>
                            )}
                        </span>
                        <span
                          className={`text-[11px] ${
                            isSelected ? "opacity-80" : "text-[var(--vf-muted)]"
                          }`}
                        >
                          {book.category} • {book.chapters} ch
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteBook(book.id)}
                      aria-label={isFav ? `Remove ${book.name} from favorites` : `Favorite ${book.name}`}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isFav
                          ? "text-[var(--vf-gold)]"
                          : isSelected
                          ? "opacity-65 hover:opacity-100"
                          : "text-[var(--vf-muted)] opacity-55 hover:opacity-100"
                      }`}
                    >
                      <Heart className="h-4 w-4" fill={isFav ? "currentColor" : "none"} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Chapters Grid & Verse Jump */}
          <div
            className={`md:col-span-7 flex-col overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:pb-5 ${
              mobileStep === "chapters" ? "flex" : "hidden md:flex"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileStep("books")}
                  aria-label="Back to books list"
                  className="md:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] text-[var(--vf-text)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div>
                  <h3 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                    {selectedBook.name}
                  </h3>
                  <p className="text-xs text-[var(--vf-muted)] mt-0.5">
                    {selectedBook.testament === "old" ? "Old Testament" : "New Testament"} •{" "}
                    {selectedBook.chapters} chapters •{" "}
                    {isOnline ? "Full Canon Available" : "Offline (Gold dots saved offline)"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateTo(selectedBook.id, selectedChapter, jumpVerse)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  Open {selectedBook.shortName} {selectedChapter}
                  {jumpVerse ? `:${jumpVerse}` : ""}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 gap-2 mb-5">
              {Array.from({ length: selectedBook.chapters }, (_, idx) => idx + 1).map(
                (chNum) => {
                  const inOfflineCache = cachedCoords.has(`${selectedBook.id}:${chNum}`);
                  const inSample = isChapterInSample(selectedBook.id, chNum);
                  const offlineReady = inOfflineCache || inSample;
                  const completed = isChapterCompleted(selectedBook.id, chNum);
                  const active = selectedChapter === chNum;

                  return (
                    <button
                      key={chNum}
                      type="button"
                      onClick={() => {
                        setSelectedChapter(chNum);
                        if (!jumpVerse) {
                          navigateTo(selectedBook.id, chNum);
                        }
                      }}
                      title={`${selectedBook.name} ${chNum}${
                        offlineReady ? " (Available offline)" : ""
                      }`}
                      className={`relative flex h-12 md:h-11 items-center justify-center rounded-xl border text-sm font-medium transition-all ${
                        active
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent shadow-xs"
                          : "bg-[var(--vf-surface)] border-[var(--vf-border)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      <span>{chNum}</span>
                      {completed && (
                        <CheckCircle2
                          className={`absolute top-1 right-1 h-2.5 w-2.5 ${
                            active ? "text-[var(--vf-accent-text)]" : "text-[var(--vf-sage)]"
                          }`}
                        />
                      )}
                      {offlineReady && !completed && (
                        <span
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${
                            active ? "bg-[var(--vf-accent-text)]" : "bg-[var(--vf-gold)]"
                          }`}
                        />
                      )}
                    </button>
                  );
                }
              )}
            </div>

            {/* Optional Verse Jump */}
            <div className="mt-auto rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[var(--vf-muted)]">
                Jump directly to a verse in{" "}
                <span className="font-medium text-[var(--vf-text)]">
                  {selectedBook.name} {selectedChapter}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={176}
                  value={jumpVerse}
                  onChange={(e) => setJumpVerse(e.target.value)}
                  placeholder="Verse #"
                  aria-label="Verse number"
                  className="w-24 min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-1.5 text-base sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                />
                <button
                  type="button"
                  onClick={() => navigateTo(selectedBook.id, selectedChapter, jumpVerse)}
                  className="min-h-[42px] rounded-xl bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
                >
                  Go
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
