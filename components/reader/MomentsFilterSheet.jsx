"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Bookmark,
  Check,
  Flame,
  Heart,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  MOMENTS_FILTERS,
  getMomentsBookOptions,
  getMomentsFilterCounts,
  getMomentsVersePool,
} from "@/lib/bible/momentsFeed";

const QUICK_SEARCH_TERMS = ["peace", "love", "faith", "shepherd", "grace", "light"];

const FILTER_SECTIONS = [
  { key: "featured", title: "Featured & Words of Jesus", groups: ["featured", "jesus"] },
  { key: "topics", title: "Topics for the Heart", groups: ["topics"] },
  { key: "scripture", title: "Scripture Scope", groups: ["scripture"] },
];

export default function MomentsFilterSheet({
  filterId,
  searchQuery,
  activeTxId,
  likedCount,
  savedCount,
  onApplySelection,
  onClose,
}) {
  const [draftQuery, setDraftQuery] = useState(searchQuery || "");

  const filterCounts = useMemo(
    () => getMomentsFilterCounts(activeTxId),
    [activeTxId]
  );
  const bookOptions = useMemo(() => getMomentsBookOptions(), []);

  const liveAllCount = useMemo(() => {
    const q = draftQuery.trim();
    if (!q) return filterCounts.all || 0;
    return getMomentsVersePool("all", activeTxId, q).length;
  }, [activeTxId, draftQuery, filterCounts.all]);

  const liveScopedCount = useMemo(() => {
    const q = draftQuery.trim();
    if (!q || filterId === "liked" || filterId === "saved") return null;
    return getMomentsVersePool(filterId, activeTxId, q).length;
  }, [activeTxId, draftQuery, filterId]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = draftQuery.trim();
    if (!trimmed) {
      onApplySelection({ filterId, searchQuery: "" });
      onClose();
      return;
    }
    const targetFilter =
      filterId === "liked" || filterId === "saved" || liveScopedCount === 0
        ? "all"
        : filterId;
    onApplySelection({ filterId: targetFilter, searchQuery: trimmed });
    onClose();
  };

  const handleQuickSearch = (term) => {
    onApplySelection({ filterId: "all", searchQuery: term });
    onClose();
  };

  const selectStream = (nextId) => {
    onApplySelection({ filterId: nextId, searchQuery: "" });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Moments Filters and Search"
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center bg-black/50 backdrop-blur-xs vf-animate-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-2xl max-h-[88dvh] md:max-h-[84vh] flex flex-col vf-animate-sheet rounded-t-3xl md:rounded-3xl vf-card shadow-[var(--vf-shadow-float)] overflow-hidden">
        {/* Header + Drag Handle */}
        <div className="shrink-0 px-5 pt-3 pb-3 border-b border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/90">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--vf-border-strong)] md:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg font-medium text-[var(--vf-text)] leading-tight">
                Moments Filters &amp; Topics
              </h2>
              <p className="text-xs text-[var(--vf-muted)] mt-0.5">
                Pick a topic, search keywords, or browse any Bible book
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Search Form inside Moments */}
          <form onSubmit={handleSearchSubmit} className="mt-3 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--vf-muted)]" />
                <input
                  type="search"
                  value={draftQuery}
                  onChange={(e) => setDraftQuery(e.target.value)}
                  placeholder="Search word, verse, Hindi book (e.g. peace, John 3)…"
                  aria-label="Search Moments verses"
                  className="w-full h-11 rounded-2xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-9 pr-9 text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:border-[var(--vf-gold)] focus:outline-none"
                />
                {draftQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftQuery("");
                      if (searchQuery) {
                        onApplySelection({ filterId, searchQuery: "" });
                      }
                    }}
                    aria-label="Clear search query"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-[var(--vf-muted)] hover:bg-[var(--vf-surface)] hover:text-[var(--vf-text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="shrink-0 h-11 rounded-2xl bg-[var(--vf-forest)] px-4 text-xs sm:text-sm font-medium text-[var(--vf-accent-text)] hover:opacity-95 active:scale-[0.98] transition-all"
              >
                {draftQuery.trim() ? `Find (${liveAllCount})` : "Reset"}
              </button>
            </div>

            {draftQuery.trim() ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--vf-muted)]">
                <span>
                  {liveAllCount > 0
                    ? `${liveAllCount} matching ${liveAllCount === 1 ? "verse" : "verses"} across Scripture`
                    : "No matching verses found — try a shorter word"}
                </span>
                {filterId !== "all" && filterId !== "liked" && filterId !== "saved" && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplySelection({ filterId: "all", searchQuery: draftQuery.trim() });
                      onClose();
                    }}
                    className="font-medium text-[var(--vf-forest)] underline underline-offset-2"
                  >
                    Search all verses ({liveAllCount})
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pt-0.5">
                <span className="shrink-0 text-[11px] text-[var(--vf-muted)]">Quick:</span>
                {QUICK_SEARCH_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => handleQuickSearch(term)}
                    className="shrink-0 rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)] hover:text-[var(--vf-text)] capitalize transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Personal Moments Collections */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)] mb-2">
              Your Collection
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => selectStream("liked")}
                className={`flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                  filterId === "liked"
                    ? "border-[var(--vf-crimson)] bg-[var(--vf-crimson-soft)] text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-bg)]/70 hover:border-[var(--vf-crimson)]/50"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]">
                    <Heart className="h-4 w-4" fill="currentColor" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs sm:text-sm font-medium text-[var(--vf-text)] truncate">
                      Liked Moments
                    </span>
                    <span className="block text-[11px] text-[var(--vf-muted)]">
                      {likedCount} {likedCount === 1 ? "verse" : "verses"}
                    </span>
                  </span>
                </span>
                {filterId === "liked" && (
                  <Check className="h-4 w-4 shrink-0 text-[var(--vf-crimson)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => selectStream("saved")}
                className={`flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                  filterId === "saved"
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-bg)]/70 hover:border-[var(--vf-gold)]/60"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]">
                    <Bookmark className="h-4 w-4" fill="currentColor" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs sm:text-sm font-medium text-[var(--vf-text)] truncate">
                      Saved Verses
                    </span>
                    <span className="block text-[11px] text-[var(--vf-muted)]">
                      {savedCount} {savedCount === 1 ? "verse" : "verses"}
                    </span>
                  </span>
                </span>
                {filterId === "saved" && (
                  <Check className="h-4 w-4 shrink-0 text-[var(--vf-gold)]" />
                )}
              </button>
            </div>
          </div>

          {/* Curated Topics & Scripture Scopes */}
          {FILTER_SECTIONS.map((sec) => {
            const items = MOMENTS_FILTERS.filter((f) => sec.groups.includes(f.group));
            if (items.length === 0) return null;
            return (
              <div key={sec.key}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)] mb-2">
                  {sec.title}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {items.map((item) => {
                    const active = filterId === item.id && !searchQuery;
                    const count = filterCounts[item.id] ?? 0;
                    const isJesus = item.group === "jesus";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectStream(item.id)}
                        className={`flex min-h-[54px] items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                          active
                            ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/70 shadow-xs"
                            : "border-[var(--vf-border)] bg-[var(--vf-bg)]/65 hover:border-[var(--vf-gold)]/55"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                              isJesus
                                ? "bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]"
                                : "bg-[var(--vf-forest-soft)] text-[var(--vf-forest)]"
                            }`}
                          >
                            {isJesus ? (
                              <Flame className="h-3.5 w-3.5" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-medium text-[var(--vf-text)] truncate">
                                {item.label}
                              </span>
                            </div>
                            {item.subtitle && (
                              <p className="text-[11px] text-[var(--vf-muted)] line-clamp-1">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="rounded-full bg-[var(--vf-surface)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--vf-muted)]">
                            {count}
                          </span>
                          {active && <Check className="h-4 w-4 text-[var(--vf-gold)]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Browse by Bible Book */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                Browse by Bible Book ({bookOptions.length})
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-muted)]">
                <BookOpen className="h-3 w-3" />
                <span>OT &amp; NT</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {bookOptions.map((book) => {
                const bookFilterId = `book:${book.id}`;
                const active = filterId === bookFilterId;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => selectStream(bookFilterId)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-all active:scale-95 ${
                      active
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                        : "border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    <span>{book.name}</span>
                    {book.hindiName && (
                      <span lang="hi" className="text-[11px] text-[var(--vf-muted)]">
                        · {book.hindiName}
                      </span>
                    )}
                    <span className="text-[10px] tabular-nums text-[var(--vf-muted)]">
                      ({book.verseCount})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
