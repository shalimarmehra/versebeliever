"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  Copy,
  Edit3,
  Image as ImageIcon,
  NotebookPen,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useNotes } from "@/hooks/useNotes";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useHighlights } from "@/hooks/useHighlights";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { getHindiBookName } from "@/data/hindiBookNames";
import { copyToClipboard } from "@/lib/utils/share";
import { formatRelativeDate } from "@/lib/utils/verseKey";

export default function NotesPage() {
  const { notes, deleteNote, hydrated } = useNotes();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getHighlight } = useHighlights();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const allTags = useMemo(() => {
    const set = new Set();
    for (const n of notes) {
      for (const t of n.tags || []) set.add(t);
    }
    return Array.from(set).sort();
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (selectedTag !== "all" && !(n.tags || []).includes(selectedTag)) {
        return false;
      }
      if (!q) return true;
      const hiName = getHindiBookName(n.bookId)?.name || "";
      const hay = `${n.reference} ${hiName} ${n.title || ""} ${n.content} ${n.verseText || ""} ${(
        n.tags || []
      ).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [notes, query, selectedTag]);

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-muted)]">
            Spiritual Journal
          </p>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)] mt-1">
            Personal Notes
          </h1>
          <p className="text-sm text-[var(--vf-muted)] mt-1">
            Reflections, prayers, and study notes anchored to the verses you read.
          </p>
        </div>

        <Link
          href="/read"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium self-start"
        >
          <NotebookPen className="h-3.5 w-3.5" />
          Open Reader to Write
        </Link>
      </div>

      {/* Search & Tag Filter */}
      {hydrated ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--vf-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes by keyword, Scripture reference, or label..."
              aria-label="Search personal notes"
              className="w-full min-h-[44px] rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] pl-10 pr-10 py-2.5 text-base sm:text-sm text-[var(--vf-text)] placeholder:text-[var(--vf-muted)] focus:outline-none focus:border-[var(--vf-gold)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {allTags.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              <button
                type="button"
                aria-pressed={selectedTag === "all"}
                onClick={() => setSelectedTag("all")}
                className={`shrink-0 min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                  selectedTag === "all"
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                All Notes ({notes.length})
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selectedTag === tag}
                  onClick={() => setSelectedTag(tag)}
                  className={`shrink-0 inline-flex min-h-[36px] items-center gap-1 rounded-full px-3.5 py-1 text-xs transition-colors ${
                    selectedTag === tag
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium"
                      : "border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Tag className="h-3 w-3" />
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="h-11 w-full rounded-2xl bg-[var(--vf-surface)]/80 animate-pulse" aria-hidden="true" />
      )}

      {!hydrated ? (
        <div className="space-y-4 animate-pulse" aria-label="Loading personal notes">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="rounded-3xl vf-card p-5 sm:p-7 space-y-3">
              <div className="h-3.5 w-36 rounded bg-[var(--vf-surface)]" />
              <div className="h-6 w-56 rounded bg-[var(--vf-surface)]" />
              <div className="h-14 w-full rounded-2xl bg-[var(--vf-surface)]/75" />
              <div className="h-4 w-3/4 rounded bg-[var(--vf-surface)]/60" />
            </div>
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-3xl vf-card p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vf-sage-soft)] text-[var(--vf-sage)]">
            <NotebookPen className="h-5 w-5" />
          </div>
          <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
            {notes.length === 0 ? "Your journal is quiet for now" : "No matching notes"}
          </h2>
          <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto">
            {notes.length === 0
              ? "Tap any verse while reading Scripture and select Note to capture a personal thought or prayer."
              : "Try another search term or tag filter."}
          </p>
          <Link
            href="/read"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95 transition-opacity"
          >
            Read Scripture
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((note) => {
            const verseSaved = isBookmarked(note.verseKey);
            const verseHighlight = getHighlight(note.verseKey);
            const versePayload = {
              key: note.verseKey,
              translation: note.translation || "WEB",
              bookId: note.bookId,
              bookName: note.bookName,
              bookOrder: note.bookOrder,
              chapter: note.chapter,
              verse: note.verse,
              text: note.verseText,
              reference: note.reference,
            };

            return (
            <article
              key={note.id}
              className="rounded-3xl vf-card p-5 sm:p-7 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/read?book=${note.bookId}&chapter=${note.chapter}&verse=${note.verse}`}
                      className="inline-flex flex-wrap items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[var(--vf-forest)] hover:underline"
                    >
                      <span>{note.reference}</span>
                      <HindiReferenceTag bookId={note.bookId} chapter={note.chapter} verse={note.verse} className="normal-case" />
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <span className="text-xs text-[var(--vf-muted)]">
                      Updated {formatRelativeDate(note.updatedAt)}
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
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-1.5">
                      {note.title}
                    </h2>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={verseSaved}
                    title={verseSaved ? "Bookmarked" : "Bookmark verse"}
                    aria-label={verseSaved ? `Remove bookmark for ${note.reference}` : `Bookmark ${note.reference}`}
                    onClick={() => {
                      const saved = toggleBookmark(versePayload, { collectionId: "favorites" });
                      showToast(saved ? `Saved ${note.reference}` : "Removed bookmark");
                    }}
                    className={`inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border p-1.5 transition-colors ${
                      verseSaved
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" fill={verseSaved ? "currentColor" : "none"} />
                  </button>

                  {note.verseText && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await copyToClipboard(`"${note.verseText}" — ${note.reference}`);
                          showToast(`Copied ${note.reference}`);
                        }}
                        aria-label={`Copy ${note.reference}`}
                        title="Copy verse"
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--vf-border)] p-1.5 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openVerseCardModal([versePayload], note.reference)}
                        aria-label={`Create verse card for ${note.reference}`}
                        title="Create verse card"
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--vf-border)] p-1.5 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => openNoteModal(versePayload, note)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3.5 py-1.5 text-xs text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  {confirmDeleteId === note.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteNote(note.id);
                          setConfirmDeleteId(null);
                          showToast("Note deleted");
                        }}
                        className="min-h-[38px] rounded-full bg-red-600 text-white px-3.5 py-1.5 text-xs font-medium"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-2 text-xs text-[var(--vf-muted)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(note.id)}
                      aria-label={`Delete note for ${note.reference}`}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--vf-border)] p-1.5 text-[var(--vf-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {note.verseText && (
                <blockquote className="rounded-2xl border-l-2 border-[var(--vf-gold)] bg-[var(--vf-surface)]/45 px-4 py-2.5 space-y-2">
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

              <p className="text-[15px] leading-relaxed text-[var(--vf-text)] whitespace-pre-wrap">
                {note.content}
              </p>

              {note.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {note.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-xs text-[var(--vf-muted)]"
                    >
                      <Tag className="h-2.5 w-2.5" />
                      {t}
                    </span>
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
