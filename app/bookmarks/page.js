"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Copy,
  FolderPlus,
  Heart,
  Highlighter,
  Image as ImageIcon,
  Layers,
  NotebookPen,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useBookmarks } from "@/hooks/useBookmarks";
import { HIGHLIGHT_COLORS, useHighlights } from "@/hooks/useHighlights";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { useNotes } from "@/hooks/useNotes";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { getHindiBookName } from "@/data/hindiBookNames";
import { copyToClipboard } from "@/lib/utils/share";
import { formatRelativeDate } from "@/lib/utils/verseKey";

export default function BookmarksPage() {
  const {
    bookmarks,
    collections,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
    updateBookmark,
    createCollection,
    deleteCollection,
    hydrated,
  } = useBookmarks();
  const { highlightsList, setHighlight, removeHighlight } = useHighlights();
  const { likedMoments, toggleLike } = useMomentLikes();
  const { getNotesForVerse } = useNotes();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [activeTab, setActiveTab] = useState("bookmarks"); // "bookmarks" | "highlights" | "liked"
  const [selectedCollection, setSelectedCollection] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "oldest" | "biblical"
  const [newColName, setNewColName] = useState("");
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [labelInputs, setLabelInputs] = useState({});
  const [hlColorFilter, setHlColorFilter] = useState("all");
  const [confirmDeleteColId, setConfirmDeleteColId] = useState(null);

  const filteredBookmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = bookmarks.filter((b) => {
      if (selectedCollection !== "all" && b.collectionId !== selectedCollection) {
        return false;
      }
      if (!q) return true;
      const hiName = getHindiBookName(b.bookId)?.name || "";
      const hay = `${b.reference} ${hiName} ${b.text} ${(b.labels || []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "biblical") {
        if ((a.bookOrder || 0) !== (b.bookOrder || 0)) {
          return (a.bookOrder || 0) - (b.bookOrder || 0);
        }
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return a.verse - b.verse;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [bookmarks, searchQuery, selectedCollection, sortBy]);

  const filteredHighlights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return highlightsList.filter((h) => {
      if (hlColorFilter !== "all" && h.color !== hlColorFilter) return false;
      if (!q) return true;
      const hiName = getHindiBookName(h.bookId)?.name || "";
      return `${h.reference} ${hiName} ${h.text}`.toLowerCase().includes(q);
    });
  }, [highlightsList, hlColorFilter, searchQuery]);

  const filteredLiked = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return likedMoments;
    return likedMoments.filter((item) => {
      const hiName = getHindiBookName(item.bookId)?.name || "";
      return `${item.reference} ${hiName} ${item.text || ""} ${item.categoryLabel || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [likedMoments, searchQuery]);

  const handleCreateCollection = (e) => {
    e.preventDefault();
    const created = createCollection(newColName);
    if (created) {
      setNewColName("");
      setShowNewColForm(false);
      setSelectedCollection(created.id);
      showToast(`Created collection "${created.name}"`);
    }
  };

  const handleAddLabel = (e, bookmark) => {
    e.preventDefault();
    const val = String(labelInputs[bookmark.id] || "").trim();
    if (!val) return;
    const current = bookmark.labels || [];
    if (!current.includes(val)) {
      updateBookmark(bookmark.id, { labels: [...current, val] });
      showToast(`Added label "${val}"`);
    }
    setLabelInputs((prev) => ({ ...prev, [bookmark.id]: "" }));
  };

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-muted)]">
            Personal Library
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)] mt-1">
            Bookmarks, Liked &amp; Highlights
          </h1>
          <p className="text-sm text-[var(--vf-muted)] mt-1">
            Organize saved verses, revisit Liked Moments, and browse highlighted passages in English &amp; हिन्दी.
          </p>
        </div>

        <div className="grid grid-cols-3 w-full sm:inline-flex sm:w-auto items-center rounded-full bg-[var(--vf-surface)] p-1 border border-[var(--vf-border)]">
          <button
            type="button"
            aria-pressed={activeTab === "bookmarks"}
            onClick={() => setActiveTab("bookmarks")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "bookmarks"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Saved ({bookmarks.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "liked"}
            onClick={() => setActiveTab("liked")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "liked"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Heart className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Liked ({likedMoments.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "highlights"}
            onClick={() => setActiveTab("highlights")}
            className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-4 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "highlights"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Highlighter className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Highlights ({highlightsList.length})</span>
          </button>
        </div>
      </div>

      {/* Search & Controls */}
      {hydrated ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--vf-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === "bookmarks"
                  ? "Search saved verses, Hindi/English references, or labels..."
                  : activeTab === "liked"
                  ? "Search liked verses in English or Hindi..."
                  : "Search highlighted verses..."
              }
              aria-label="Search saved verses"
              className="w-full min-h-[44px] rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] pl-10 pr-10 py-2.5 text-base sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {activeTab === "bookmarks" && (
            <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort bookmarks"
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-base sm:text-xs font-medium text-[var(--vf-text)]"
              >
                <option value="newest">Newest Saved</option>
                <option value="oldest">Oldest Saved</option>
                <option value="biblical">Biblical Order</option>
              </select>

              <button
                type="button"
                onClick={() => setShowNewColForm((p) => !p)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] whitespace-nowrap"
              >
                <FolderPlus className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
                New Collection
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 animate-pulse" aria-hidden="true">
          <div className="h-11 w-full sm:flex-1 rounded-2xl bg-[var(--vf-surface)]/80" />
          <div className="grid grid-cols-2 sm:flex gap-2">
            <div className="h-11 sm:w-32 rounded-2xl bg-[var(--vf-surface)]/80" />
            <div className="h-11 sm:w-36 rounded-2xl bg-[var(--vf-surface)]/80" />
          </div>
        </div>
      )}

      {/* Create Collection Form */}
      {showNewColForm && activeTab === "bookmarks" && (
        <form
          onSubmit={handleCreateCollection}
          className="rounded-2xl vf-surface p-4 flex flex-wrap items-center gap-2.5"
        >
          <input
            type="text"
            required
            autoFocus
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            placeholder="Collection name (e.g. Morning Devotion, Promises)..."
            className="flex-1 min-w-[200px] min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-2 text-base sm:text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
          />
          <button
            type="submit"
            className="min-h-[40px] rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setShowNewColForm(false)}
            className="min-h-[40px] rounded-full px-3 py-2 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            Cancel
          </button>
        </form>
      )}

      {activeTab === "bookmarks" ? (
        <>
          {/* Collections Filter Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCollection("all")}
              className={`shrink-0 min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedCollection === "all"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              All ({bookmarks.length})
            </button>
            {collections.map((col) => {
              const count = bookmarks.filter((b) => b.collectionId === col.id).length;
              const active = selectedCollection === col.id;
              return (
                <div key={col.id} className="inline-flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCollection(col.id)}
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {col.name} ({count})
                  </button>
                  {!col.isDefault && active && (
                    confirmDeleteColId === col.id ? (
                      <div className="ml-1.5 inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            deleteCollection(col.id);
                            setConfirmDeleteColId(null);
                            setSelectedCollection("all");
                            showToast(`Deleted "${col.name}" (verses moved to Personal)`);
                          }}
                          className="min-h-[34px] rounded-full bg-red-600 px-2.5 text-[11px] font-medium text-white hover:bg-red-700"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteColId(null)}
                          className="min-h-[34px] px-1.5 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteColId(col.id)}
                        title="Delete custom collection"
                        aria-label={`Delete collection ${col.name}`}
                        className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>

          {/* Bookmarks List */}
          {!hydrated ? (
            <div className="grid grid-cols-1 gap-4 animate-pulse" aria-label="Loading saved verses">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="rounded-3xl vf-card p-5 sm:p-6 space-y-3">
                  <div className="flex justify-between">
                    <div className="h-4 w-32 rounded bg-[var(--vf-surface)]" />
                    <div className="h-6 w-24 rounded-full bg-[var(--vf-surface)]" />
                  </div>
                  <div className="h-5 w-full rounded bg-[var(--vf-surface)]/80" />
                  <div className="h-5 w-4/5 rounded bg-[var(--vf-surface)]/60" />
                </div>
              ))}
            </div>
          ) : filteredBookmarks.length === 0 ? (
            <div className="rounded-3xl vf-card p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]">
                <Bookmark className="h-5 w-5" />
              </div>
              <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                {bookmarks.length === 0 ? "No saved verses yet" : "No matching bookmarks"}
              </h2>
              <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto">
                {bookmarks.length === 0
                  ? "Tap any verse while reading Scripture to bookmark it into a collection."
                  : "Try clearing your search filter or choosing another collection."}
              </p>
              <Link
                href="/read"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
              >
                Open Reader
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredBookmarks.map((bm) => (
                <article
                  key={bm.id}
                  className="rounded-3xl vf-card p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Link
                        href={`/read?book=${bm.bookId}&chapter=${bm.chapter}&verse=${bm.verse}`}
                        className="inline-flex flex-wrap items-center gap-1 text-sm font-semibold text-[var(--vf-forest)] hover:underline"
                      >
                        <span>
                          {bm.reference} ({bm.translation || "WEB"})
                        </span>
                        <HindiReferenceTag bookId={bm.bookId} chapter={bm.chapter} verse={bm.verse} />
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                      <span className="text-xs text-[var(--vf-muted)]">
                        • {formatRelativeDate(bm.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={bm.collectionId || "favorites"}
                        onChange={(e) => {
                          updateBookmark(bm.id, { collectionId: e.target.value });
                          showToast("Updated collection");
                        }}
                        aria-label={`Collection for ${bm.reference}`}
                        className="min-h-[38px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 py-1 text-base sm:text-xs text-[var(--vf-text)]"
                      >
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <p className="font-scripture-newsreader text-lg leading-relaxed text-[var(--vf-text)]">
                    &ldquo;{bm.text}&rdquo;
                  </p>

                  <HindiCompanionBlock
                    bookId={bm.bookId}
                    chapter={bm.chapter}
                    verse={bm.verse}
                    primaryTranslationId={bm.translationId || bm.translation}
                    showReference={false}
                  />

                  {/* Personal Labels & Actions */}
                  <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(bm.labels || []).map((label) => (
                        <span
                          key={label}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface)] px-2.5 py-1 text-xs text-[var(--vf-text-soft)]"
                        >
                          <Tag className="h-2.5 w-2.5 text-[var(--vf-muted)]" />
                          {label}
                          <button
                            type="button"
                            onClick={() =>
                              updateBookmark(bm.id, {
                                labels: (bm.labels || []).filter((l) => l !== label),
                              })
                            }
                            aria-label={`Remove label ${label}`}
                            className="p-0.5 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                      <form
                        onSubmit={(e) => handleAddLabel(e, bm)}
                        className="inline-flex items-center gap-1"
                      >
                        <input
                          type="text"
                          value={labelInputs[bm.id] || ""}
                          onChange={(e) =>
                            setLabelInputs((prev) => ({
                              ...prev,
                              [bm.id]: e.target.value,
                            }))
                          }
                          placeholder="+ label"
                          aria-label={`Add label for ${bm.reference}`}
                          className="w-28 min-h-[36px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1 text-base sm:text-xs text-[var(--vf-text)] focus:w-36 transition-all focus:outline-none focus:border-[var(--vf-gold)]"
                        />
                        {(labelInputs[bm.id] || "").trim() && (
                          <button
                            type="submit"
                            aria-label="Save label"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-forest)] hover:bg-[var(--vf-surface)]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </form>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const existingNotes = getNotesForVerse(bm.id);
                          openNoteModal(
                            {
                              key: bm.id,
                              translation: bm.translation || "WEB",
                              bookId: bm.bookId,
                              bookName: bm.bookName,
                              bookOrder: bm.bookOrder || 0,
                              chapter: bm.chapter,
                              verse: bm.verse,
                              text: bm.text,
                              reference: bm.reference,
                            },
                            existingNotes[0] || null
                          );
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <NotebookPen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                        <span>
                          {getNotesForVerse(bm.id).length > 0
                            ? `Note (${getNotesForVerse(bm.id).length})`
                            : "Note"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyToClipboard(`"${bm.text}" — ${bm.reference}`);
                          showToast(`Copied ${bm.reference}`);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openVerseCardModal(
                            [
                              {
                                key: bm.id,
                                bookId: bm.bookId,
                                chapter: bm.chapter,
                                verse: bm.verse,
                                text: bm.text,
                                reference: bm.reference,
                                translation: bm.translation || "WEB",
                              },
                            ],
                            bm.reference
                          )
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Card
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          removeBookmark(bm.id);
                          showToast(`Removed ${bm.reference}`);
                        }}
                        aria-label={`Remove bookmark ${bm.reference}`}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : activeTab === "liked" ? (
        /* Liked Moments Tab */
        <>
          {filteredLiked.length === 0 ? (
            <div className="rounded-3xl vf-card p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]">
                <Heart className="h-5 w-5" />
              </div>
              <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                {likedMoments.length === 0 ? "No liked verses yet" : "No matching liked verses"}
              </h2>
              <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto">
                Double-tap any verse or tap the Heart button on Moments to keep your favorite verses here with English &amp; हिन्दी.
              </p>
              <Link
                href="/moments"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
              >
                <Layers className="h-3.5 w-3.5" />
                Explore Moments
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredLiked.map((item) => {
                const verseKey =
                  item.key ||
                  `${item.translationId || "ENGWEBP"}:${item.bookId}:${item.chapter}:${item.verse}`;
                const saved = isBookmarked(verseKey);
                return (
                  <article
                    key={item.id || verseKey}
                    className="rounded-3xl vf-card p-5 sm:p-6 space-y-4 border border-[var(--vf-border)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                          className="inline-flex flex-wrap items-center gap-1 text-sm font-semibold text-[var(--vf-forest)] hover:underline"
                        >
                          <span>
                            {item.reference} ({item.translation || "WEB"})
                          </span>
                          <HindiReferenceTag
                            bookId={item.bookId}
                            chapter={item.chapter}
                            verse={item.verse}
                          />
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        {item.categoryLabel && (
                          <span className="rounded-full bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--vf-text)]">
                            {item.categoryLabel}
                          </span>
                        )}
                      </div>

                      {item.likedAt && (
                        <span className="text-xs text-[var(--vf-muted)]">
                          Liked {formatRelativeDate(item.likedAt)}
                        </span>
                      )}
                    </div>

                    {item.text && (
                      <p className="font-scripture-newsreader text-lg leading-relaxed text-[var(--vf-text)]">
                        &ldquo;{item.text}&rdquo;
                      </p>
                    )}

                    <HindiCompanionBlock
                      bookId={item.bookId}
                      chapter={item.chapter}
                      verse={item.verse}
                      primaryTranslationId={item.translationId || item.translation}
                      showReference={false}
                    />

                    <div className="pt-3 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/moments?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                        >
                          <Layers className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                          <span>Open in Moments</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => {
                            const nowSaved = toggleBookmark(
                              {
                                key: verseKey,
                                translation: item.translation || "WEB",
                                bookId: item.bookId,
                                bookName: item.bookName,
                                bookOrder: item.bookOrder || 0,
                                chapter: item.chapter,
                                verse: item.verse,
                                text: item.text || "",
                                reference: item.reference,
                              },
                              { collectionId: "favorites" }
                            );
                            showToast(nowSaved ? `Bookmarked ${item.reference}` : "Bookmark removed");
                          }}
                          className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                            saved
                              ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                              : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                          }`}
                        >
                          <Bookmark
                            className="h-3.5 w-3.5 text-[var(--vf-gold)]"
                            fill={saved ? "currentColor" : "none"}
                          />
                          <span>{saved ? "Saved" : "Save"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            await copyToClipboard(`"${item.text || ""}" — ${item.reference}`);
                            showToast(`Copied ${item.reference}`);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openVerseCardModal(
                              [
                                {
                                  key: verseKey,
                                  bookId: item.bookId,
                                  chapter: item.chapter,
                                  verse: item.verse,
                                  text: item.text || "",
                                  reference: item.reference,
                                  translation: item.translation || "WEB",
                                },
                              ],
                              item.reference
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          <span>Card</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          toggleLike(item);
                          showToast(`Removed heart from ${item.reference}`);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)] px-3 py-1.5 text-xs font-medium text-[var(--vf-crimson)] hover:opacity-90"
                      >
                        <Heart className="h-3.5 w-3.5" fill="currentColor" />
                        <span>Liked</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Highlights Tab */
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={hlColorFilter === "all"}
              onClick={() => setHlColorFilter("all")}
              className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                hlColorFilter === "all"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              All Colors ({highlightsList.length})
            </button>
            {HIGHLIGHT_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                aria-pressed={hlColorFilter === color.id}
                onClick={() => setHlColorFilter(color.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  hlColorFilter === color.id
                    ? "border-[var(--vf-text)] font-medium text-[var(--vf-text)] bg-[var(--vf-surface-elevated)]"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: color.swatch }}
                />
                {color.label}
              </button>
            ))}
          </div>

          {filteredHighlights.length === 0 ? (
            <div className="rounded-3xl vf-card p-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-sage-soft)] text-[var(--vf-sage)]">
                <Highlighter className="h-5 w-5" />
              </div>
              <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                No highlighted verses yet
              </h2>
              <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto">
                Select any verse in the reader and choose from Sage, Gold, Rose, Blue, or
                Lavender highlights.
              </p>
              <Link
                href="/read"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
              >
                Open Reader
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {filteredHighlights.map((hl) => (
                <article
                  key={hl.verseKey}
                  className={`rounded-3xl border border-[var(--vf-border)] p-5 space-y-3 hl-${hl.color}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/read?book=${hl.bookId}&chapter=${hl.chapter}&verse=${hl.verse}`}
                      className="inline-flex flex-wrap items-center gap-1 text-sm font-semibold text-[var(--vf-forest)] hover:underline"
                    >
                      <span>{hl.reference}</span>
                      <HindiReferenceTag bookId={hl.bookId} chapter={hl.chapter} verse={hl.verse} />
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>

                    <div className="flex items-center gap-2">
                      {HIGHLIGHT_COLORS.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          aria-label={`Change highlight to ${color.label}`}
                          onClick={() => {
                            setHighlight(
                              {
                                key: hl.verseKey,
                                translation: hl.translation,
                                bookId: hl.bookId,
                                bookName: hl.bookName,
                                bookOrder: hl.bookOrder,
                                chapter: hl.chapter,
                                verse: hl.verse,
                                text: hl.text,
                                reference: hl.reference,
                              },
                              color.id
                            );
                            showToast(`Changed highlight to ${color.label}`);
                          }}
                          className={`h-7 w-7 md:h-5 md:w-5 rounded-full border transition-transform ${
                            hl.color === color.id
                              ? "border-[var(--vf-text)] scale-110"
                              : "border-black/15 opacity-75 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: color.swatch }}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          removeHighlight(hl.verseKey);
                          showToast("Highlight removed");
                        }}
                        aria-label={`Remove highlight on ${hl.reference}`}
                        className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4 md:h-3.5 md:w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="font-scripture-newsreader text-lg leading-relaxed text-[var(--vf-text)]">
                    {hl.text}
                  </p>
                  <HindiCompanionBlock
                    bookId={hl.bookId}
                    chapter={hl.chapter}
                    verse={hl.verse}
                    primaryTranslationId={hl.translation}
                    showReference={false}
                  />
                  <div className="pt-2 border-t border-[var(--vf-border)]/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={isBookmarked(hl.verseKey)}
                        onClick={() => {
                          const saved = toggleBookmark(
                            {
                              key: hl.verseKey,
                              translation: hl.translation,
                              bookId: hl.bookId,
                              bookName: hl.bookName,
                              bookOrder: hl.bookOrder,
                              chapter: hl.chapter,
                              verse: hl.verse,
                              text: hl.text,
                              reference: hl.reference,
                            },
                            { collectionId: "favorites" }
                          );
                          showToast(saved ? `Bookmarked ${hl.reference}` : "Bookmark removed");
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${
                          isBookmarked(hl.verseKey)
                            ? "border-[var(--vf-gold)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] font-medium"
                            : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5 text-[var(--vf-gold)]"
                          fill={isBookmarked(hl.verseKey) ? "currentColor" : "none"}
                        />
                        {isBookmarked(hl.verseKey) ? "Bookmarked" : "Bookmark"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const existing = getNotesForVerse(hl.verseKey);
                          openNoteModal(
                            {
                              key: hl.verseKey,
                              translation: hl.translation,
                              bookId: hl.bookId,
                              bookName: hl.bookName,
                              bookOrder: hl.bookOrder,
                              chapter: hl.chapter,
                              verse: hl.verse,
                              text: hl.text,
                              reference: hl.reference,
                            },
                            existing[0] || null
                          );
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <NotebookPen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                        {getNotesForVerse(hl.verseKey).length > 0
                          ? `Note (${getNotesForVerse(hl.verseKey).length})`
                          : "Note"}
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          await copyToClipboard(`"${hl.text}" — ${hl.reference}`);
                          showToast(`Copied ${hl.reference}`);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openVerseCardModal(
                            [
                              {
                                key: hl.verseKey,
                                bookId: hl.bookId,
                                chapter: hl.chapter,
                                verse: hl.verse,
                                text: hl.text,
                                reference: hl.reference,
                                translation: hl.translation || "WEB",
                              },
                            ],
                            hl.reference
                          )
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Card
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
