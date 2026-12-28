"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  FolderPlus,
  Heart,
  Highlighter,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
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
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { getHindiBookName } from "@/data/hindiBookNames";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { parseScriptureReference, formatVerseReference } from "@/lib/bible/bibleReferences";
import { resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { copyToClipboard } from "@/lib/utils/share";
import { formatRelativeDate } from "@/lib/utils/verseKey";

export default function BookmarksPage() {
  const {
    bookmarks,
    collections,
    isBookmarked,
    addBookmark,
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
  const { preferences } = useReadingPreferences();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [activeTab, setActiveTab] = useState("bookmarks"); // "bookmarks" | "liked" | "highlights"
  const [selectedCollection, setSelectedCollection] = useState("all");
  const [selectedLabel, setSelectedLabel] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "oldest" | "biblical"
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "list"

  const [showQuickSave, setShowQuickSave] = useState(false);
  const [quickRefInput, setQuickRefInput] = useState("");
  const [quickColId, setQuickColId] = useState("favorites");
  const [savingVerse, setSavingVerse] = useState(false);

  const [newColName, setNewColName] = useState("");
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [labelInputs, setLabelInputs] = useState({});
  const [hlColorFilter, setHlColorFilter] = useState("all");
  const [confirmDeleteColId, setConfirmDeleteColId] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });

  const allLabels = useMemo(() => {
    const set = new Set();
    for (const b of bookmarks) {
      for (const lbl of b.labels || []) set.add(lbl);
    }
    return Array.from(set).sort();
  }, [bookmarks]);

  const parsedQuickVerse = useMemo(() => {
    const clean = quickRefInput.trim();
    if (!clean) return null;
    const parsed = parseScriptureReference(clean);
    if (!parsed || parsed.outOfRangeChapter || !parsed.book) return null;
    const spec = {
      bookId: parsed.book.id,
      chapter: parsed.chapter,
      verse: parsed.verse || 1,
      ...(parsed.endVerse && parsed.endVerse > (parsed.verse || 1)
        ? { endVerse: parsed.endVerse }
        : {}),
    };
    const local =
      getPassageFromDataset(spec, activeTxId, { skipCustom: !hydrated, skipClientCache: !hydrated }) ||
      getPassageFromDataset(spec, "ENGWEBP", { skipCustom: !hydrated, skipClientCache: !hydrated });

    return {
      spec,
      book: parsed.book,
      reference:
        local?.reference ||
        formatVerseReference({
          bookId: parsed.book.id,
          bookName: parsed.book.name,
          chapter: spec.chapter,
          verse: spec.verse,
          endVerse: spec.endVerse,
        }),
      text: local?.text || "",
      translation: local?.translation || "WEB",
    };
  }, [activeTxId, hydrated, quickRefInput]);

  const handleQuickSaveSubmit = async (e) => {
    e.preventDefault();
    if (!parsedQuickVerse || savingVerse) return;
    setSavingVerse(true);
    try {
      let passage = null;
      const res = await loadPassage(parsedQuickVerse.spec, {
        translation: activeTxId,
        sourceMode: preferences.dataSourceMode || "auto",
      });
      if (res?.status === "ok" && res.verses?.length) {
        passage = res;
      }
      const firstVerse = passage?.verses?.[0];
      addBookmark(
        {
          key:
            firstVerse?.key ||
            `${activeTxId}:${parsedQuickVerse.book.id}:${parsedQuickVerse.spec.chapter}:${parsedQuickVerse.spec.verse}`,
          translationId: activeTxId,
          translation: passage?.translation || parsedQuickVerse.translation,
          bookId: parsedQuickVerse.book.id,
          apiBookId: parsedQuickVerse.book.apiId,
          bookName: parsedQuickVerse.book.name,
          bookOrder: parsedQuickVerse.book.order,
          chapter: parsedQuickVerse.spec.chapter,
          verse: parsedQuickVerse.spec.verse,
          endVerse: parsedQuickVerse.spec.endVerse,
          text: passage?.text || parsedQuickVerse.text || parsedQuickVerse.reference,
          reference: passage?.reference || parsedQuickVerse.reference,
        },
        { collectionId: quickColId }
      );
      showToast(`Saved ${passage?.reference || parsedQuickVerse.reference}`);
      setQuickRefInput("");
      setShowQuickSave(false);
    } finally {
      setSavingVerse(false);
    }
  };

  const filteredBookmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = bookmarks.filter((b) => {
      if (selectedCollection !== "all" && b.collectionId !== selectedCollection) {
        return false;
      }
      if (selectedLabel !== "all" && !(b.labels || []).includes(selectedLabel)) {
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
  }, [bookmarks, searchQuery, selectedCollection, selectedLabel, sortBy]);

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
    const list = !q
      ? likedMoments
      : likedMoments.filter((item) => {
          const hiName = getHindiBookName(item.bookId)?.name || "";
          return `${item.reference} ${hiName} ${item.text || ""} ${item.categoryLabel || ""}`
            .toLowerCase()
            .includes(q);
        });
    if (sortBy === "biblical") {
      return [...list].sort((a, b) => {
        if ((a.bookOrder || 0) !== (b.bookOrder || 0)) {
          return (a.bookOrder || 0) - (b.bookOrder || 0);
        }
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return a.verse - b.verse;
      });
    }
    return list;
  }, [likedMoments, searchQuery, sortBy]);

  const activeItemsForCopy =
    activeTab === "bookmarks"
      ? filteredBookmarks
      : activeTab === "liked"
      ? filteredLiked
      : filteredHighlights;

  const handleCopyVisible = async () => {
    if (activeItemsForCopy.length === 0) return;
    const text = activeItemsForCopy
      .map((item, i) => `${i + 1}. ${item.reference}\n   "${item.text || ""}"`)
      .join("\n\n");
    const ok = await copyToClipboard(text);
    if (ok) {
      showToast(`Copied ${activeItemsForCopy.length} verse${activeItemsForCopy.length === 1 ? "" : "s"}`);
    }
  };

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
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      {/* Compact Header & 3-Tab Switch */}
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              Saved &amp; Highlights
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
              Bookmarks, Liked Moments, and highlighted passages in English &amp; हिन्दी.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab("bookmarks");
                setShowQuickSave((p) => !p);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95"
            >
              {showQuickSave ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{showQuickSave ? "Close" : "Save Verse"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("bookmarks");
                setShowNewColForm((p) => !p);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Collection</span>
            </button>
          </div>
        </div>

        {/* 3 Primary Tabs */}
        <div
          className="grid grid-cols-3 sm:inline-flex items-center rounded-full bg-[var(--vf-surface)] p-1 border border-[var(--vf-border)]"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "bookmarks"}
            onClick={() => setActiveTab("bookmarks")}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-4 py-1 text-xs font-medium transition-colors ${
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
            role="tab"
            aria-selected={activeTab === "liked"}
            onClick={() => setActiveTab("liked")}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-4 py-1 text-xs font-medium transition-colors ${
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
            role="tab"
            aria-selected={activeTab === "highlights"}
            onClick={() => setActiveTab("highlights")}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-4 py-1 text-xs font-medium transition-colors ${
              activeTab === "highlights"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Highlighter className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Highlights ({highlightsList.length})</span>
          </button>
        </div>
      </section>

      {/* Quick Direct Verse Saver */}
      {showQuickSave && (
        <form
          onSubmit={handleQuickSaveSubmit}
          className="rounded-3xl vf-card p-4 sm:p-5 space-y-3 border border-[var(--vf-gold)]/45 vf-animate-pop"
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              autoFocus
              required
              value={quickRefInput}
              onChange={(e) => setQuickRefInput(e.target.value)}
              placeholder="Enter reference (e.g. John 3:16, Psalm 23:1, मत्ती 5:8)..."
              aria-label="Bible verse reference to bookmark"
              className="flex-1 min-h-[40px] rounded-xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] px-3.5 py-1.5 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            <select
              value={quickColId}
              onChange={(e) => setQuickColId(e.target.value)}
              aria-label="Target collection"
              className="min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)]"
            >
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!parsedQuickVerse || savingVerse}
              className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium disabled:opacity-45"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{savingVerse ? "Saving..." : "Save Verse"}</span>
            </button>
          </div>
          {parsedQuickVerse && (
            <p className="text-xs text-[var(--vf-text-soft)] bg-[var(--vf-surface)]/55 rounded-xl px-3 py-2">
              <strong className="text-[var(--vf-forest)]">{parsedQuickVerse.reference}</strong>
              {parsedQuickVerse.text ? ` — "${parsedQuickVerse.text}"` : " — Ready to save"}
            </p>
          )}
        </form>
      )}

      {/* Create Collection Form */}
      {showNewColForm && activeTab === "bookmarks" && (
        <form
          onSubmit={handleCreateCollection}
          className="rounded-3xl vf-surface p-4 flex flex-wrap items-center gap-2.5 vf-animate-pop"
        >
          <input
            type="text"
            required
            autoFocus
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            placeholder="Collection name (e.g. Morning Devotion, Promises)..."
            className="flex-1 min-w-[200px] min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-1.5 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
          />
          <button
            type="submit"
            className="min-h-[38px] rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setShowNewColForm(false)}
            className="min-h-[38px] rounded-full px-3 py-1.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Search, Sort, View & Filters Bar */}
      {hydrated ? (
        <section className="rounded-3xl vf-card p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--vf-muted)]" />
              <input
                type="search"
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
                className="w-full min-h-[38px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-9 pr-8 py-1 text-xs sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 shrink-0">
              {activeTab !== "highlights" && (
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort verses"
                  className="min-h-[36px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 py-1 text-xs font-medium text-[var(--vf-text)]"
                >
                  <option value="newest">Newest</option>
                  {activeTab === "bookmarks" && <option value="oldest">Oldest</option>}
                  <option value="biblical">Biblical Order</option>
                </select>
              )}

              <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5">
                <button
                  type="button"
                  aria-pressed={viewMode === "cards"}
                  onClick={() => setViewMode("cards")}
                  aria-label="Cards view"
                  className={`rounded-full p-1.5 transition-colors ${
                    viewMode === "cards"
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  aria-label="Compact list view"
                  className={`rounded-full p-1.5 transition-colors ${
                    viewMode === "list"
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>

              {activeItemsForCopy.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyVisible}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </button>
              )}
            </div>
          </div>

          {/* Sub-Filters for Active Tab */}
          {activeTab === "bookmarks" && (
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCollection("all")}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedCollection === "all"
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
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
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                          : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      {col.name} ({count})
                    </button>
                    {!col.isDefault && active && (
                      confirmDeleteColId === col.id ? (
                        <div className="ml-1 inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              deleteCollection(col.id);
                              setConfirmDeleteColId(null);
                              setSelectedCollection("all");
                              showToast(`Deleted "${col.name}"`);
                            }}
                            className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-medium text-white"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteColId(null)}
                            className="px-1.5 text-[11px] text-[var(--vf-muted)]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteColId(col.id)}
                          aria-label={`Delete collection ${col.name}`}
                          className="ml-1 p-1 text-[var(--vf-muted)] hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )
                    )}
                  </div>
                );
              })}

              {allLabels.length > 0 && (
                <>
                  <span className="text-[var(--vf-border-strong)] mx-0.5 shrink-0">|</span>
                  {allLabels.map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setSelectedLabel((prev) => (prev === lbl ? "all" : lbl))}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                        selectedLabel === lbl
                          ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/70 text-[var(--vf-text)] font-medium"
                          : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      <Tag className="h-2.5 w-2.5" />
                      {lbl}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}

          {activeTab === "highlights" && (
            <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              <button
                type="button"
                aria-pressed={hlColorFilter === "all"}
                onClick={() => setHlColorFilter("all")}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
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
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
                    hlColorFilter === color.id
                      ? "border-[var(--vf-text)] font-medium text-[var(--vf-text)] bg-[var(--vf-surface)]"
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
          )}
        </section>
      ) : (
        <div className="h-14 w-full rounded-3xl bg-[var(--vf-surface)]/80 animate-pulse" aria-hidden="true" />
      )}

      {/* ==================== TAB 1: SAVED BOOKMARKS ==================== */}
      {activeTab === "bookmarks" && (
        !hydrated ? (
          <div className="space-y-3 animate-pulse" aria-label="Loading saved verses">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="rounded-3xl vf-card p-5 space-y-3">
                <div className="h-4 w-32 rounded bg-[var(--vf-surface)]" />
                <div className="h-5 w-full rounded bg-[var(--vf-surface)]/80" />
              </div>
            ))}
          </div>
        ) : filteredBookmarks.length === 0 ? (
          <div className="rounded-3xl vf-card p-8 text-center space-y-3">
            <Bookmark className="h-7 w-7 text-[var(--vf-gold)] mx-auto" />
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              {bookmarks.length === 0 ? "No saved verses yet" : "No matching bookmarks"}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
              {bookmarks.length === 0
                ? "Tap Save Verse above or bookmark any verse while reading Scripture."
                : "Try clearing your search, collection, or label filter."}
            </p>
            {bookmarks.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCollection("all");
                  setSelectedLabel("all");
                }}
                className="rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                href="/read"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium"
              >
                Open Reader
              </Link>
            )}
          </div>
        ) : viewMode === "list" ? (
          <section className="rounded-3xl vf-card divide-y divide-[var(--vf-border)]">
            {filteredBookmarks.map((bm) => (
              <div key={bm.id} className="p-3.5 sm:p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/read?book=${bm.bookId}&chapter=${bm.chapter}&verse=${bm.verse}`}
                    className="text-xs font-semibold text-[var(--vf-forest)] hover:underline"
                  >
                    {bm.reference} ({bm.translation || "WEB"})
                    <HindiReferenceTag bookId={bm.bookId} chapter={bm.chapter} verse={bm.verse} />
                  </Link>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await copyToClipboard(`"${bm.text}" — ${bm.reference}`);
                        showToast(`Copied ${bm.reference}`);
                      }}
                      aria-label={`Copy ${bm.reference}`}
                      className="p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeBookmark(bm.id);
                        showToast(`Removed ${bm.reference}`);
                      }}
                      aria-label={`Remove ${bm.reference}`}
                      className="p-1 text-[var(--vf-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-scripture-newsreader text-[var(--vf-text-soft)] line-clamp-2">
                  &ldquo;{bm.text}&rdquo;
                </p>
              </div>
            ))}
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredBookmarks.map((bm) => (
              <article key={bm.id} className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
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
                      {formatRelativeDate(bm.createdAt)}
                    </span>
                  </div>

                  <select
                    value={bm.collectionId || "favorites"}
                    onChange={(e) => {
                      updateBookmark(bm.id, { collectionId: e.target.value });
                      showToast("Updated collection");
                    }}
                    aria-label={`Collection for ${bm.reference}`}
                    className="min-h-[34px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 py-1 text-xs text-[var(--vf-text)]"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="font-scripture-newsreader text-base sm:text-lg leading-relaxed text-[var(--vf-text)]">
                  &ldquo;{bm.text}&rdquo;
                </p>

                <HindiCompanionBlock
                  bookId={bm.bookId}
                  chapter={bm.chapter}
                  verse={bm.verse}
                  primaryTranslationId={bm.translationId || bm.translation}
                  showReference={false}
                  compact
                />

                <div className="pt-2.5 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(bm.labels || []).map((label) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-xs text-[var(--vf-text-soft)]"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedLabel(label)}
                          className="inline-flex items-center gap-1 hover:text-[var(--vf-text)]"
                        >
                          <Tag className="h-2.5 w-2.5 text-[var(--vf-muted)]" />
                          {label}
                        </button>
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
                          <X className="h-3 w-3" />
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
                        className="w-24 min-h-[32px] rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-0.5 text-xs text-[var(--vf-text)] focus:w-32 transition-all focus:outline-none focus:border-[var(--vf-gold)]"
                      />
                      {(labelInputs[bm.id] || "").trim() && (
                        <button
                          type="submit"
                          aria-label="Save label"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--vf-forest)] hover:bg-[var(--vf-surface)]"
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
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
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
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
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
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeBookmark(bm.id);
                        showToast(`Removed ${bm.reference}`);
                      }}
                      aria-label={`Remove bookmark ${bm.reference}`}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border border-[var(--vf-border)] px-2 text-xs text-[var(--vf-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {/* ==================== TAB 2: LIKED MOMENTS ==================== */}
      {activeTab === "liked" && (
        filteredLiked.length === 0 ? (
          <div className="rounded-3xl vf-card p-8 text-center space-y-3">
            <Heart className="h-7 w-7 text-[var(--vf-crimson)] mx-auto" />
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              {likedMoments.length === 0 ? "No liked verses yet" : "No matching liked verses"}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
              Double-tap any verse or tap Heart on Moments to save verses here in English &amp; हिन्दी.
            </p>
            <Link
              href="/moments"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium"
            >
              <Layers className="h-3.5 w-3.5" />
              Explore Moments
            </Link>
          </div>
        ) : viewMode === "list" ? (
          <section className="rounded-3xl vf-card divide-y divide-[var(--vf-border)]">
            {filteredLiked.map((item) => {
              const verseKey =
                item.key ||
                `${item.translationId || "ENGWEBP"}:${item.bookId}:${item.chapter}:${item.verse}`;
              return (
                <div key={item.id || verseKey} className="p-3.5 sm:p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/moments?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                      className="text-xs font-semibold text-[var(--vf-forest)] hover:underline"
                    >
                      {item.reference}
                      <HindiReferenceTag bookId={item.bookId} chapter={item.chapter} verse={item.verse} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        toggleLike(item);
                        showToast(`Removed heart from ${item.reference}`);
                      }}
                      className="text-xs text-[var(--vf-crimson)]"
                    >
                      Unlike
                    </button>
                  </div>
                  {item.text && (
                    <p className="text-sm font-scripture-newsreader text-[var(--vf-text-soft)] line-clamp-2">
                      &ldquo;{item.text}&rdquo;
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredLiked.map((item) => {
              const verseKey =
                item.key ||
                `${item.translationId || "ENGWEBP"}:${item.bookId}:${item.chapter}:${item.verse}`;
              const saved = isBookmarked(verseKey);
              return (
                <article key={item.id || verseKey} className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                        className="inline-flex flex-wrap items-center gap-1 text-sm font-semibold text-[var(--vf-forest)] hover:underline"
                      >
                        <span>
                          {item.reference} ({item.translation || "WEB"})
                        </span>
                        <HindiReferenceTag bookId={item.bookId} chapter={item.chapter} verse={item.verse} />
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
                        {formatRelativeDate(item.likedAt)}
                      </span>
                    )}
                  </div>

                  {item.text && (
                    <p className="font-scripture-newsreader text-base sm:text-lg leading-relaxed text-[var(--vf-text)]">
                      &ldquo;{item.text}&rdquo;
                    </p>
                  )}

                  <HindiCompanionBlock
                    bookId={item.bookId}
                    chapter={item.chapter}
                    verse={item.verse}
                    primaryTranslationId={item.translationId || item.translation}
                    showReference={false}
                    compact
                  />

                  <div className="pt-2.5 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/moments?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                      >
                        <Layers className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                        <span>Moments</span>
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
                        className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${
                          saved
                            ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                            : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5 text-[var(--vf-gold)]" fill={saved ? "currentColor" : "none"} />
                        <span>{saved ? "Saved" : "Save"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyToClipboard(`"${item.text || ""}" — ${item.reference}`);
                          showToast(`Copied ${item.reference}`);
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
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
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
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
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)] px-3 py-1 text-xs font-medium text-[var(--vf-crimson)] hover:opacity-90"
                    >
                      <Heart className="h-3.5 w-3.5" fill="currentColor" />
                      <span>Liked</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* ==================== TAB 3: HIGHLIGHTS ==================== */}
      {activeTab === "highlights" && (
        filteredHighlights.length === 0 ? (
          <div className="rounded-3xl vf-card p-8 text-center space-y-3">
            <Highlighter className="h-7 w-7 text-[var(--vf-sage)] mx-auto" />
            <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
              No highlighted verses yet
            </h2>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
              Select any verse in Chapters and pick Sage, Gold, Rose, Blue, or Lavender.
            </p>
            <Link
              href="/read"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium"
            >
              Open Reader
            </Link>
          </div>
        ) : viewMode === "list" ? (
          <section className="rounded-3xl vf-card divide-y divide-[var(--vf-border)]">
            {filteredHighlights.map((hl) => (
              <div key={hl.verseKey} className={`p-3.5 sm:p-4 space-y-1.5 hl-${hl.color}`}>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/read?book=${hl.bookId}&chapter=${hl.chapter}&verse=${hl.verse}`}
                    className="text-xs font-semibold text-[var(--vf-forest)] hover:underline"
                  >
                    {hl.reference}
                    <HindiReferenceTag bookId={hl.bookId} chapter={hl.chapter} verse={hl.verse} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      removeHighlight(hl.verseKey);
                      showToast("Highlight removed");
                    }}
                    aria-label={`Remove highlight on ${hl.reference}`}
                    className="p-1 text-[var(--vf-muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-sm font-scripture-newsreader text-[var(--vf-text)] line-clamp-2">
                  {hl.text}
                </p>
              </div>
            ))}
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredHighlights.map((hl) => (
              <article
                key={hl.verseKey}
                className={`rounded-3xl border border-[var(--vf-border)] p-4 sm:p-5 space-y-3 hl-${hl.color}`}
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

                  <div className="flex items-center gap-1.5">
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
                        className={`h-6 w-6 rounded-full border transition-transform ${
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
                      className="ml-1 flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="font-scripture-newsreader text-base sm:text-lg leading-relaxed text-[var(--vf-text)]">
                  {hl.text}
                </p>

                <HindiCompanionBlock
                  bookId={hl.bookId}
                  chapter={hl.chapter}
                  verse={hl.verse}
                  primaryTranslationId={hl.translation}
                  showReference={false}
                  compact
                />

                <div className="pt-2 border-t border-[var(--vf-border)]/70 flex flex-wrap items-center gap-1.5">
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
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${
                      isBookmarked(hl.verseKey)
                        ? "border-[var(--vf-gold)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] font-medium"
                        : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5 text-[var(--vf-gold)]" fill={isBookmarked(hl.verseKey) ? "currentColor" : "none"} />
                    <span>{isBookmarked(hl.verseKey) ? "Bookmarked" : "Bookmark"}</span>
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
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                  >
                    <NotebookPen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                    <span>
                      {getNotesForVerse(hl.verseKey).length > 0
                        ? `Note (${getNotesForVerse(hl.verseKey).length})`
                        : "Note"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await copyToClipboard(`"${hl.text}" — ${hl.reference}`);
                      showToast(`Copied ${hl.reference}`);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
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
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-xs text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Card</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      )}
    </div>
  );
}
