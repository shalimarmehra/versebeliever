"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Edit3,
  Image as ImageIcon,
  LayoutGrid,
  List,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useNotes } from "@/hooks/useNotes";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useHighlights } from "@/hooks/useHighlights";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { getHindiBookName } from "@/data/hindiBookNames";
import { getPassageFromDataset } from "@/lib/bible/bibleProvider";
import { parseScriptureReference, formatVerseReference } from "@/lib/bible/bibleReferences";
import { resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { copyToClipboard } from "@/lib/utils/share";
import { formatRelativeDate } from "@/lib/utils/verseKey";

const QUICK_TAGS = ["promise", "prayer", "study", "peace", "sermon"];

export default function NotesPage() {
  const { notes, saveNote, togglePinned, deleteNote, hydrated } = useNotes();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getHighlight } = useHighlights();
  const { preferences } = useReadingPreferences();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("all");
  const [scopeTab, setScopeTab] = useState("all"); // "all" | "pinned" | "verse" | "general"
  const [sortBy, setSortBy] = useState("recent"); // "recent" | "book"
  const [viewMode, setViewMode] = useState("cards"); // "cards" | "list"
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Direct quick composer on /notes
  const [composerOpen, setComposerOpen] = useState(false);
  const [verseInput, setVerseInput] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTagsInput, setNewTagsInput] = useState("");
  const [newPinned, setNewPinned] = useState(false);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });

  const parsedDraftVerse = useMemo(() => {
    const clean = verseInput.trim();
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
    const passage =
      getPassageFromDataset(spec, activeTxId, { skipCustom: !hydrated, skipClientCache: !hydrated }) ||
      getPassageFromDataset(spec, "ENGWEBP", { skipCustom: !hydrated, skipClientCache: !hydrated });

    return {
      key: `${activeTxId}:${spec.bookId}:${spec.chapter}:${spec.verse}`,
      translationId: activeTxId,
      translation: passage?.translation || "WEB",
      bookId: parsed.book.id,
      apiBookId: parsed.book.apiId,
      bookName: parsed.book.name,
      bookOrder: parsed.book.order,
      chapter: spec.chapter,
      verse: spec.verse,
      text: passage?.text || "",
      reference:
        passage?.reference ||
        formatVerseReference({
          bookId: parsed.book.id,
          bookName: parsed.book.name,
          chapter: spec.chapter,
          verse: spec.verse,
          endVerse: spec.endVerse,
        }),
    };
  }, [activeTxId, hydrated, verseInput]);

  const handleSaveQuickNote = (e) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    const tags = newTagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    saveNote(parsedDraftVerse, {
      title: newTitle,
      content: newContent,
      tags,
      pinned: newPinned,
    });
    setVerseInput("");
    setNewTitle("");
    setNewContent("");
    setNewTagsInput("");
    setNewPinned(false);
    setComposerOpen(false);
    showToast(parsedDraftVerse ? `Saved note on ${parsedDraftVerse.reference}` : "Saved personal note");
  };

  const toggleDraftTag = (tag) => {
    const cur = newTagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const has = cur.some((t) => t.toLowerCase() === tag.toLowerCase());
    setNewTagsInput(
      (has ? cur.filter((t) => t.toLowerCase() !== tag.toLowerCase()) : [...cur, tag]).join(", ")
    );
  };

  const allTags = useMemo(() => {
    const set = new Set();
    for (const n of notes) {
      for (const t of n.tags || []) set.add(t);
    }
    return Array.from(set).sort();
  }, [notes]);

  const stats = useMemo(() => {
    const pinnedCount = notes.filter((n) => n.pinned).length;
    const bookSet = new Set(notes.map((n) => n.bookId).filter(Boolean));
    return {
      total: notes.length,
      pinned: pinnedCount,
      tags: allTags.length,
      books: bookSet.size,
    };
  }, [allTags.length, notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (scopeTab === "pinned" && !n.pinned) return false;
        if (scopeTab === "verse" && !n.bookId) return false;
        if (scopeTab === "general" && Boolean(n.bookId)) return false;
        if (selectedTag !== "all" && !(n.tags || []).includes(selectedTag)) {
          return false;
        }
        if (!q) return true;
        const hiName = n.bookId ? getHindiBookName(n.bookId)?.name || "" : "";
        const hay = `${n.reference || ""} ${hiName} ${n.title || ""} ${n.content} ${
          n.verseText || ""
        } ${(n.tags || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .slice()
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) {
          return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        }
        if (sortBy === "book") {
          const orderDiff = (a.bookOrder || 999) - (b.bookOrder || 999);
          if (orderDiff !== 0) return orderDiff;
          if ((a.chapter || 0) !== (b.chapter || 0)) return (a.chapter || 0) - (b.chapter || 0);
          return (a.verse || 0) - (b.verse || 0);
        }
        return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
      });
  }, [notes, query, scopeTab, selectedTag, sortBy]);

  const handleCopyFiltered = async () => {
    if (filteredNotes.length === 0) return;
    const text = filteredNotes
      .map((n, i) => {
        const ref = n.reference || "Study Note";
        const heading = n.title ? ` — ${n.title}` : "";
        const tags = n.tags?.length ? `\n   [${n.tags.join(", ")}]` : "";
        return `${i + 1}. ${ref}${heading}\n   ${n.content}${tags}`;
      })
      .join("\n\n");
    const ok = await copyToClipboard(text);
    if (ok) showToast(`Copied ${filteredNotes.length} note${filteredNotes.length === 1 ? "" : "s"}`);
  };

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      {/* Compact Header & Metrics */}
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
              Personal Notes
            </h1>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)]">
              Study reflections, verse annotations, and quiet thoughts stored privately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-expanded={composerOpen}
              onClick={() => setComposerOpen((prev) => !prev)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 transition-opacity"
            >
              {composerOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{composerOpen ? "Close Writer" : "New Note"}</span>
            </button>

            <Link
              href="/read"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Reader</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Total Notes</span>
            <strong className="font-semibold text-[var(--vf-text)]">{hydrated ? stats.total : 0}</strong>
          </div>
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Pinned</span>
            <strong className="font-semibold text-[var(--vf-gold)]">{hydrated ? stats.pinned : 0}</strong>
          </div>
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Topics</span>
            <strong className="font-semibold text-[var(--vf-forest)]">{hydrated ? stats.tags : 0}</strong>
          </div>
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/50 px-3 py-2 flex items-center justify-between">
            <span className="text-[var(--vf-muted)]">Books Studied</span>
            <strong className="font-semibold text-[var(--vf-sage)]">{hydrated ? stats.books : 0}</strong>
          </div>
        </div>
      </section>

      {/* Direct Quick Note Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSaveQuickNote}
          className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5 border border-[var(--vf-gold)]/45 vf-animate-pop"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
              Write a Study Note
            </h2>
            <button
              type="button"
              aria-pressed={newPinned}
              onClick={() => setNewPinned((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                newPinned
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              <Pin className="h-3 w-3 text-[var(--vf-gold)]" />
              <span>{newPinned ? "Pinned" : "Pin"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="quick-note-verse" className="block text-xs font-medium text-[var(--vf-muted)] mb-1">
                Verse Reference (optional)
              </label>
              <input
                id="quick-note-verse"
                type="text"
                value={verseInput}
                onChange={(e) => setVerseInput(e.target.value)}
                placeholder="e.g. John 3:16 or Psalm 23:1"
                className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-1.5 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
            </div>
            <div>
              <label htmlFor="quick-note-title" className="block text-xs font-medium text-[var(--vf-muted)] mb-1">
                Heading (optional)
              </label>
              <input
                id="quick-note-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Brief study heading..."
                className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3.5 py-1.5 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
            </div>
          </div>

          {parsedDraftVerse && (
            <div className="rounded-xl bg-[var(--vf-surface)]/55 border-l-2 border-[var(--vf-gold)] px-3.5 py-2 space-y-1 text-xs">
              <span className="font-semibold text-[var(--vf-forest)]">
                Linked: {parsedDraftVerse.reference}
                <HindiReferenceTag
                  bookId={parsedDraftVerse.bookId}
                  chapter={parsedDraftVerse.chapter}
                  verse={parsedDraftVerse.verse}
                />
              </span>
              {parsedDraftVerse.text && (
                <p className="font-scripture-newsreader text-[var(--vf-text-soft)] line-clamp-2">
                  &ldquo;{parsedDraftVerse.text}&rdquo;
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="quick-note-content" className="block text-xs font-medium text-[var(--vf-muted)] mb-1">
              Note / Reflection
            </label>
            <textarea
              id="quick-note-content"
              rows={3}
              required
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write your reflection, sermon takeaway, or Scripture observation..."
              className="w-full rounded-xl border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] px-3.5 py-2.5 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 space-y-1.5">
              <input
                type="text"
                value={newTagsInput}
                onChange={(e) => setNewTagsInput(e.target.value)}
                aria-label="Note labels"
                placeholder="Labels (comma separated, e.g. promise, prayer)"
                className="w-full min-h-[38px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1 text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
              <div className="flex flex-wrap gap-1">
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleDraftTag(tag)}
                    className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/60 px-2.5 py-0.5 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!newContent.trim()}
              className="shrink-0 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium disabled:opacity-50 hover:opacity-95"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Note</span>
            </button>
          </div>
        </form>
      )}

      {/* Search, Tabs, Sort & Tag Filter */}
      {hydrated ? (
        <section className="rounded-3xl vf-card p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--vf-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, Hindi/English reference, verse text, or labels..."
                aria-label="Search personal notes"
                className="w-full min-h-[38px] rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-bg)] pl-9 pr-8 py-1 text-xs sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 shrink-0">
              <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5 text-[11px]">
                {[
                  { id: "recent", label: "Recent" },
                  { id: "book", label: "Book Order" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={sortBy === s.id}
                    onClick={() => setSortBy(s.id)}
                    className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                      sortBy === s.id
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "text-[var(--vf-muted)]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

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

              {filteredNotes.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyFiltered}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 py-1 text-xs font-medium text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </button>
              )}
            </div>
          </div>

          {/* Scope Tabs + Label Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
            {[
              { id: "all", label: `All (${notes.length})` },
              { id: "pinned", label: `Pinned (${stats.pinned})` },
              { id: "verse", label: "Anchored to Verse" },
              { id: "general", label: "General Notes" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={scopeTab === tab.id}
                onClick={() => setScopeTab(tab.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  scopeTab === tab.id
                    ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/65 text-[var(--vf-text)]"
                    : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {allTags.length > 0 && (
              <>
                <span className="text-[var(--vf-border-strong)] mx-0.5 shrink-0">|</span>
                <button
                  type="button"
                  aria-pressed={selectedTag === "all"}
                  onClick={() => setSelectedTag("all")}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    selectedTag === "all"
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] text-[var(--vf-muted)]"
                  }`}
                >
                  All Labels
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selectedTag === tag}
                    onClick={() => setSelectedTag((prev) => (prev === tag ? "all" : tag))}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                      selectedTag === tag
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium"
                        : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    <Tag className="h-2.5 w-2.5" />
                    {tag}
                  </button>
                ))}
              </>
            )}
          </div>
        </section>
      ) : (
        <div className="h-11 w-full rounded-2xl bg-[var(--vf-surface)]/80 animate-pulse" aria-hidden="true" />
      )}

      {!hydrated ? (
        <div className="space-y-4 animate-pulse" aria-label="Loading personal notes">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="rounded-3xl vf-card p-5 space-y-3">
              <div className="h-3.5 w-36 rounded bg-[var(--vf-surface)]" />
              <div className="h-6 w-56 rounded bg-[var(--vf-surface)]" />
              <div className="h-14 w-full rounded-2xl bg-[var(--vf-surface)]/75" />
            </div>
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-3xl vf-card p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-sage-soft)] text-[var(--vf-sage)]">
            <NotebookPen className="h-5 w-5" />
          </div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            {notes.length === 0 ? "Your journal is quiet for now" : "No matching notes"}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto">
            {notes.length === 0
              ? "Click New Note above to write a study reflection right here, or tap any verse in Chapters."
              : "Try clearing your search, label, or scope filter."}
          </p>
          <button
            type="button"
            onClick={() => {
              if (notes.length === 0) {
                setComposerOpen(true);
              } else {
                setQuery("");
                setSelectedTag("all");
                setScopeTab("all");
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95"
          >
            {notes.length === 0 ? "Write First Note" : "Reset Filters"}
          </button>
        </div>
      ) : viewMode === "list" ? (
        <section className="rounded-3xl vf-card divide-y divide-[var(--vf-border)]">
          {filteredNotes.map((note) => {
            const versePayload = note.bookId
              ? {
                  key: note.verseKey,
                  translation: note.translation || "WEB",
                  bookId: note.bookId,
                  bookName: note.bookName,
                  bookOrder: note.bookOrder,
                  chapter: note.chapter,
                  verse: note.verse,
                  text: note.verseText,
                  reference: note.reference,
                }
              : {
                  reference: note.reference || "Personal Study Note",
                  text: "",
                };

            return (
              <div key={note.id} className="p-3.5 sm:p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {note.pinned && <Pin className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />}
                    {note.bookId ? (
                      <Link
                        href={`/read?book=${note.bookId}&chapter=${note.chapter}&verse=${note.verse}`}
                        className="text-xs font-semibold text-[var(--vf-forest)] hover:underline"
                      >
                        {note.reference}
                        <HindiReferenceTag bookId={note.bookId} chapter={note.chapter} verse={note.verse} />
                      </Link>
                    ) : (
                      <span className="text-xs font-semibold text-[var(--vf-gold)]">
                        Study Note
                      </span>
                    )}
                    {note.title && (
                      <span className="text-sm font-serif-display font-medium text-[var(--vf-text)] truncate">
                        · {note.title}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0 text-xs">
                    <span className="text-[11px] text-[var(--vf-muted)] mr-1">
                      {formatRelativeDate(note.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openNoteModal(versePayload, note)}
                      className="rounded-full border border-[var(--vf-border)] px-2.5 py-0.5 text-[11px] hover:border-[var(--vf-gold)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteNote(note.id);
                        showToast("Note deleted");
                      }}
                      aria-label={`Delete note ${note.reference || note.title}`}
                      className="p-1 text-[var(--vf-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] line-clamp-2">
                  {note.content}
                </p>
              </div>
            );
          })}
        </section>
      ) : (
        <div className="space-y-3.5">
          {filteredNotes.map((note) => {
            const hasVerse = Boolean(note.bookId);
            const verseSaved = hasVerse ? isBookmarked(note.verseKey) : false;
            const verseHighlight = hasVerse ? getHighlight(note.verseKey) : null;
            const versePayload = hasVerse
              ? {
                  key: note.verseKey,
                  translation: note.translation || "WEB",
                  bookId: note.bookId,
                  bookName: note.bookName,
                  bookOrder: note.bookOrder,
                  chapter: note.chapter,
                  verse: note.verse,
                  text: note.verseText,
                  reference: note.reference,
                }
              : {
                  reference: note.reference || "Personal Study Note",
                  text: "",
                };

            return (
              <article
                key={note.id}
                className={`rounded-3xl vf-card p-4 sm:p-6 space-y-3.5 border ${
                  note.pinned ? "border-[var(--vf-gold)]/65" : "border-[var(--vf-border)]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {note.pinned && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-2 py-0.5 text-[10px] font-semibold text-[var(--vf-text)]">
                          <Pin className="h-2.5 w-2.5 text-[var(--vf-gold)]" />
                          Pinned
                        </span>
                      )}
                      {hasVerse ? (
                        <Link
                          href={`/read?book=${note.bookId}&chapter=${note.chapter}&verse=${note.verse}`}
                          className="inline-flex flex-wrap items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[var(--vf-forest)] hover:underline"
                        >
                          <span>{note.reference}</span>
                          <HindiReferenceTag bookId={note.bookId} chapter={note.chapter} verse={note.verse} className="normal-case" />
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                          General Study Note
                        </span>
                      )}
                      <span className="text-xs text-[var(--vf-muted)]">
                        {formatRelativeDate(note.updatedAt)}
                      </span>
                      {verseHighlight && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium text-[var(--vf-text)] hl-${verseHighlight.color}`}
                        >
                          Highlighted
                        </span>
                      )}
                    </div>
                    {note.title && (
                      <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                        {note.title}
                      </h2>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        togglePinned(note.id);
                        showToast(note.pinned ? "Unpinned note" : "Pinned note to top");
                      }}
                      aria-label={note.pinned ? "Unpin note" : "Pin note"}
                      title={note.pinned ? "Unpin" : "Pin to top"}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                        note.pinned
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                          : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>

                    {hasVerse && (
                      <button
                        type="button"
                        aria-pressed={verseSaved}
                        title={verseSaved ? "Bookmarked" : "Bookmark verse"}
                        aria-label={verseSaved ? `Remove bookmark for ${note.reference}` : `Bookmark ${note.reference}`}
                        onClick={() => {
                          const saved = toggleBookmark(versePayload, { collectionId: "favorites" });
                          showToast(saved ? `Saved ${note.reference}` : "Removed bookmark");
                        }}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                          verseSaved
                            ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                            : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" fill={verseSaved ? "currentColor" : "none"} />
                      </button>
                    )}

                    {note.verseText && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await copyToClipboard(`"${note.verseText}" — ${note.reference}\n\nNote: ${note.content}`);
                            showToast(`Copied ${note.reference}`);
                          }}
                          aria-label={`Copy ${note.reference}`}
                          title="Copy verse & note"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openVerseCardModal([versePayload], note.reference)}
                          aria-label={`Create verse card for ${note.reference}`}
                          title="Create verse card"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => openNoteModal(versePayload, note)}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--vf-border)] px-3 text-xs text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === note.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            deleteNote(note.id);
                            setConfirmDeleteId(null);
                            showToast("Note deleted");
                          }}
                          className="h-8 rounded-full bg-red-600 text-white px-3 text-xs font-medium"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 px-2 text-xs text-[var(--vf-muted)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(note.id)}
                        aria-label={`Delete note for ${note.reference || note.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {note.verseText && (
                  <blockquote className="rounded-2xl border-l-2 border-[var(--vf-gold)] bg-[var(--vf-surface)]/45 px-4 py-2.5 space-y-1.5">
                    <p className="font-scripture-newsreader text-sm leading-relaxed text-[var(--vf-text-soft)]">
                      &ldquo;{note.verseText}&rdquo;
                    </p>
                    <HindiCompanionBlock
                      bookId={note.bookId}
                      chapter={note.chapter}
                      verse={note.verse}
                      primaryTranslationId={note.translation}
                      showReference={false}
                      compact
                    />
                  </blockquote>
                )}

                <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--vf-text)] whitespace-pre-wrap">
                  {note.content}
                </p>

                {note.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {note.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTag(t)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      >
                        <Tag className="h-2.5 w-2.5" />
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
