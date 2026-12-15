"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Copy,
  Crown,
  Heart,
  HeartHandshake,
  Image as ImageIcon,
  NotebookPen,
  Plus,
  Share2,
  Tag,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useCompetitionPrep } from "@/hooks/useCompetitionPrep";
import { useMomentLikes } from "@/hooks/useMomentLikes";
import { HIGHLIGHT_COLORS, useHighlights } from "@/hooks/useHighlights";
import { useNotes } from "@/hooks/useNotes";
import { useAppShell } from "@/components/shared/AppContext";
import { copyToClipboard, shareContent } from "@/lib/utils/share";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { formatRelativeDate } from "@/lib/utils/verseKey";
import { getTranslationMeta } from "@/lib/bible/bibleTranslations";
import { BIBLE_BOOK_GUIDE_MAP } from "@/data/bibleBooksGuide";
import { BIBLE_CHARACTER_MAP } from "@/data/bibleCharacters";
import { getCrossReferencesForVerse } from "@/data/crossReferences";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";

export default function VerseDetailsModal({ verse, onClose }) {
  const {
    collections,
    getBookmark,
    addBookmark,
    removeBookmark,
    updateBookmark,
  } = useBookmarks();
  const { getHighlight, setHighlight, removeHighlight } = useHighlights();
  const { isLiked, toggleLike } = useMomentLikes();
  const { importVersesBatch } = useCompetitionPrep();
  const { getNotesForVerse, deleteNote } = useNotes();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [newLabel, setNewLabel] = useState("");
  const [likePopNonce, setLikePopNonce] = useState(0);
  const dialogRef = useRef(null);

  useEffect(() => {
    const prevEl = typeof document !== "undefined" ? document.activeElement : null;
    const focusTimer = setTimeout(() => dialogRef.current?.focus(), 30);
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      if (prevEl && prevEl.isConnected && typeof prevEl.focus === "function") {
        prevEl.focus();
      }
    };
  }, [onClose]);

  if (!verse) return null;

  const bookmark = getBookmark(verse.key);
  const liked = isLiked(verse);
  const highlight = getHighlight(verse.key);
  const verseNotes = getNotesForVerse(verse.key);
  const txMeta = getTranslationMeta(verse.translationId || verse.translation);
  const crossRefs = getCrossReferencesForVerse(verse.bookId, verse.chapter, verse.verse);
  const bookGuide = BIBLE_BOOK_GUIDE_MAP[verse.bookId] || null;
  const bookCharacters = (bookGuide?.keyCharacterIds || [])
    .map((cid) => BIBLE_CHARACTER_MAP[cid])
    .filter(Boolean)
    .slice(0, 5);

  const handleToggleBookmark = () => {
    if (bookmark) {
      removeBookmark(verse.key);
      showToast(`Removed bookmark for ${verse.reference}`);
    } else {
      addBookmark(verse, { collectionId: "favorites" });
      showToast(`Bookmarked ${verse.reference}`);
    }
  };

  const handleAddLabel = (e) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    if (!bookmark) {
      addBookmark(verse, { collectionId: "favorites", labels: [trimmed] });
    } else {
      const existing = bookmark.labels || [];
      if (!existing.includes(trimmed)) {
        updateBookmark(verse.key, { labels: [...existing, trimmed] });
      }
    }
    setNewLabel("");
    showToast(`Added label "${trimmed}"`);
  };

  const handleRemoveLabel = (labelToRemove) => {
    if (!bookmark) return;
    updateBookmark(verse.key, {
      labels: (bookmark.labels || []).filter((l) => l !== labelToRemove),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/45 backdrop-blur-xs p-0 md:p-6 vf-animate-fade"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${verse.reference}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-xl max-h-[92dvh] rounded-t-3xl md:rounded-3xl vf-card overflow-hidden flex flex-col vf-animate-sheet md:vf-animate-pop focus:outline-none"
      >
        {/* Mobile sheet drag handle */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden bg-[var(--vf-surface)]/55">
          <span className="h-1 w-10 rounded-full bg-[var(--vf-border-strong)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--vf-border)] px-4 sm:px-5 py-3.5 md:py-4 bg-[var(--vf-surface)]/55">
          <div>
            <h2 className="font-serif-display text-xl font-medium text-[var(--vf-text)]">
              {verse.reference}
              <HindiReferenceTag bookId={verse.bookId} chapter={verse.chapter} verse={verse.verse} />
            </h2>
            <p className="text-xs text-[var(--vf-muted)] mt-0.5">
              {txMeta?.name || "Holy Bible"} ({txMeta?.abbreviation || verse.translation || "WEB"}) • Verse Details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verse details"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pb-5 space-y-6">
          {/* Scripture Quote */}
          <blockquote
            className={`rounded-2xl border border-[var(--vf-border)] p-4 sm:p-5 space-y-3 ${
              highlight ? `hl-${highlight.color}` : "bg-[var(--vf-surface)]/40"
            }`}
          >
            <p className="font-scripture-newsreader text-lg leading-relaxed text-[var(--vf-text)]">
              {verse.text}
            </p>
            <HindiCompanionBlock
              bookId={verse.bookId}
              chapter={verse.chapter}
              verse={verse.verse}
              primaryTranslationId={verse.translationId || verse.translation}
            />
          </blockquote>

          {/* Quick Share / Like / Copy / Card Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={liked}
              onClick={() => {
                const res = toggleLike(verse);
                if (res.liked) setLikePopNonce((n) => n + 1);
                showToast(
                  res.liked ? `Liked ${verse.reference}` : "Removed from Liked Moments"
                );
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium active:scale-[0.97] transition-all ${
                liked
                  ? "border-[var(--vf-crimson)] bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-crimson)]"
              }`}
            >
              <Heart
                key={likePopNonce}
                className={`h-3.5 w-3.5 ${likePopNonce > 0 && liked ? "vf-animate-heart-pop" : ""}`}
                fill={liked ? "currentColor" : "none"}
              />
              <span>{liked ? "Liked" : "Like"}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await copyToClipboard(`"${verse.text}" — ${verse.reference} (${verse.translation})`);
                showToast(`Copied ${verse.reference}`);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy with Reference
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await shareContent({
                  title: verse.reference,
                  text: `"${verse.text}" — ${verse.reference} (${verse.translation})`,
                });
                if (res.ok && res.method === "clipboard") {
                  showToast("Copied verse to share");
                }
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                openVerseCardModal([verse], verse.reference);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
            >
              <ImageIcon className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              Create Verse Card
            </button>
            <button
              type="button"
              onClick={() => {
                const res = importVersesBatch([verse]);
                const added = res.addedNew + res.enabledExisting;
                showToast(
                  added > 0
                    ? `Added ${verse.reference} to Competition Sheet`
                    : `${verse.reference} is already in your Competition Sheet`
                );
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/45 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
            >
              <Trophy className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              + Competition Sheet
            </button>
            <Link
              href="/prayers"
              onClick={() => onClose?.()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
            >
              <HeartHandshake className="h-3.5 w-3.5 text-[var(--vf-crimson)]" />
              Pray With Verse
            </Link>
          </div>

          {/* Christ Connection & Key Characters in This Book */}
          {(bookGuide?.christConnection || bookCharacters.length > 0) && (
            <div className="rounded-2xl border border-[var(--vf-gold)]/35 bg-[var(--vf-gold-soft)]/25 p-4 space-y-2.5">
              {bookGuide?.christConnection && (
                <p className="text-xs text-[var(--vf-text)] leading-relaxed">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--vf-gold)] mr-1">
                    <Crown className="h-3.5 w-3.5" />
                    Christ in Book:
                  </span>
                  {bookGuide.christConnection}
                </p>
              )}
              {bookCharacters.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-muted)] mr-1">
                    <Users className="h-3 w-3" />
                    Key People:
                  </span>
                  {bookCharacters.map((ch) => (
                    <Link
                      key={ch.id}
                      href={`/characters?focus=${ch.id}`}
                      onClick={() => onClose?.()}
                      className="rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      {ch.name.split(" (")[0]}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Highlight Color Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                Highlight Color
              </span>
              {highlight && (
                <button
                  type="button"
                  onClick={() => {
                    removeHighlight(verse.key);
                    showToast("Highlight removed");
                  }}
                  className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {HIGHLIGHT_COLORS.map((color) => {
                const active = highlight?.color === color.id;
                return (
                  <button
                    key={color.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setHighlight(verse, color.id);
                      showToast(`Highlighted in ${color.label}`);
                    }}
                    aria-label={`Highlight ${color.label}`}
                    className={`flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs active:scale-[0.97] transition-all ${
                      active
                        ? "border-[var(--vf-text)] font-medium text-[var(--vf-text)]"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: color.swatch }}
                    />
                    <span>{color.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bookmark & Collection Organization */}
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bookmark
                  className="h-4 w-4 text-[var(--vf-gold)]"
                  fill={bookmark ? "currentColor" : "none"}
                />
                <span className="text-sm font-medium text-[var(--vf-text)]">
                  Bookmark & Collection
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleBookmark}
                className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                  bookmark
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                }`}
              >
                {bookmark ? "Saved (Remove)" : "Save Bookmark"}
              </button>
            </div>

            {bookmark && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {collections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        updateBookmark(verse.key, { collectionId: col.id });
                        showToast(`Moved to ${col.name}`);
                      }}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1 text-xs transition-colors ${
                        bookmark.collectionId === col.id
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                          : "bg-[var(--vf-surface-elevated)] border border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      {bookmark.collectionId === col.id && <Check className="h-3 w-3" />}
                      {col.name}
                    </button>
                  ))}
                </div>

                {/* Personal Labels */}
                <div className="pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {(bookmark.labels || []).map((label) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface-elevated)] border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-text-soft)]"
                      >
                        <Tag className="h-2.5 w-2.5 text-[var(--vf-muted)]" />
                        {label}
                        <button
                          type="button"
                          onClick={() => handleRemoveLabel(label)}
                          aria-label={`Remove label ${label}`}
                          className="p-0.5 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <form onSubmit={handleAddLabel} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="Add personal label..."
                      className="flex-1 min-h-[42px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-3 py-1.5 text-base sm:text-xs text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>

          {/* Personal Notes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                Personal Notes ({verseNotes.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  openNoteModal(verse, null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
              >
                <NotebookPen className="h-3.5 w-3.5" />
                Add Note
              </button>
            </div>

            {verseNotes.length === 0 ? (
              <p className="text-xs text-[var(--vf-muted)] py-2">
                No reflections saved for this verse yet.
              </p>
            ) : (
              <div className="space-y-2">
                {verseNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {note.title && (
                          <h4 className="text-sm font-medium text-[var(--vf-text)]">
                            {note.title}
                          </h4>
                        )}
                        <span className="text-[11px] text-[var(--vf-muted)]">
                          {formatRelativeDate(note.updatedAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose?.();
                            openNoteModal(verse, note);
                          }}
                          className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] px-2 py-1"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteNote(note.id);
                            showToast("Note deleted");
                          }}
                          aria-label="Delete note"
                          className="text-[var(--vf-muted)] hover:text-red-600 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--vf-text-soft)] whitespace-pre-wrap">
                      {note.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Connected Scripture (Cross-References) */}
          {crossRefs.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--vf-border)]">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                  Connected Scripture ({crossRefs.length})
                </span>
                <p className="text-[11px] text-[var(--vf-muted)] mt-0.5">
                  Theme: <strong className="text-[var(--vf-text)]">{crossRefs[0].theme}</strong>
                </p>
              </div>
              <div className="space-y-2">
                {crossRefs.map((xref) => (
                  <div key={`${xref.bookId}:${xref.chapter}:${xref.verse}`} className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--vf-gold)]">
                      {xref.label}
                    </span>
                    <LiveScriptureSnippet spec={xref} compact />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
