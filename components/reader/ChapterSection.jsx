"use client";

import { memo } from "react";
import { Bookmark, Check, Copy, NotebookPen } from "lucide-react";

const ChapterSection = memo(function ChapterSection({
  section,
  isFirst,
  preferences,
  selectedKeys,
  highlightedVerseKey,
  isBookmarked,
  getHighlight,
  hasNotesForVerse,
  isCompleted,
  onToggleCompleted,
  onToggleSelectVerse,
  onQuickBookmark,
  onQuickCopy,
  onOpenNote,
}) {
  const fontClass =
    preferences.fontFamily === "serif-lora"
      ? "font-scripture-lora"
      : preferences.fontFamily === "serif-georgia"
      ? "font-scripture-georgia"
      : preferences.fontFamily === "sans-clean"
      ? "font-scripture-sans"
      : "font-scripture-newsreader";

  const lineHeightValue =
    preferences.lineHeight === "compact"
      ? 1.66
      : preferences.lineHeight === "airy"
      ? 2.16
      : 1.9;

  return (
    <article
      data-chapter-section={`${section.book.id}:${section.chapter}`}
      aria-label={`${section.book.name} Chapter ${section.chapter}`}
      className={
        isFirst
          ? "scroll-mt-28 pt-8 sm:pt-12 pb-6"
          : "scroll-mt-28 pt-6 sm:pt-10 pb-6"
      }
    >
      {/* Editorial Chapter Page-Turn Transition */}
      {!isFirst && (
        <div
          className="py-8 sm:py-12 flex flex-col items-center gap-3"
          aria-hidden="true"
        >
          <div className="flex w-full max-w-xs items-center gap-4">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--vf-border-strong)] to-transparent" />
            <span className="text-[10px] tracking-[0.3em] text-[var(--vf-gold)]">
              ✦
            </span>
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--vf-border-strong)] to-transparent" />
          </div>
        </div>
      )}

      {/* Editorial Book & Chapter Heading */}
      {preferences.showChapterHeadings && (
        <header className="mb-8 sm:mb-11 flex items-end justify-between gap-4 border-b border-[var(--vf-border)]/70 pb-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--vf-gold)]">
              {section.book.name} · {section.translation}
            </p>
            <h2 className="font-serif-display text-3xl sm:text-[2.5rem] font-normal tracking-tight text-[var(--vf-text)] leading-none mt-2">
              Chapter {section.chapter}
            </h2>
            {section.subtitle && (
              <p className="mt-2.5 text-sm italic text-[var(--vf-muted)] font-scripture-newsreader">
                {section.subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              onToggleCompleted(section.book.id, section.chapter, !isCompleted)
            }
            aria-pressed={isCompleted}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs active:scale-95 transition-all ${
              isCompleted
                ? "bg-[var(--vf-sage-soft)] text-[var(--vf-text)] font-medium"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/70"
            }`}
          >
            <Check
              className={`h-3.5 w-3.5 ${
                isCompleted ? "text-[var(--vf-sage)]" : "opacity-60"
              }`}
            />
            <span>{isCompleted ? "Read" : "Mark read"}</span>
          </button>
        </header>
      )}

      {/* Flowing Verses */}
      <div className="space-y-1.5 sm:space-y-2">
        {section.verses.map((verse) => {
          const selected = selectedKeys.has(verse.key);
          const bookmarked = isBookmarked(verse.key);
          const highlight = getHighlight(verse.key);
          const hasNote = hasNotesForVerse(verse.key);
          const isTargetPulse = highlightedVerseKey === verse.key;

          return (
            <div
              key={verse.key}
              id={`verse-${verse.bookId}-${verse.chapter}-${verse.verse}`}
              data-verse-observer={`${verse.bookId}:${verse.chapter}:${verse.verse}`}
              className={`group relative scroll-mt-32 rounded-xl -mx-2.5 sm:-mx-3.5 px-2.5 sm:px-3.5 py-2 transition-colors duration-150 ${
                selected
                  ? "bg-[var(--vf-gold-soft)] border-l-2 border-[var(--vf-gold)] pl-3 sm:pl-4"
                  : highlight
                  ? `hl-${highlight.color}`
                  : "hover:bg-[var(--vf-surface)]/45"
              } ${isTargetPulse ? "ring-1 ring-[var(--vf-gold)] bg-[var(--vf-gold-soft)]" : ""}`}
            >
              <p
                className={`${fontClass} vf-scripture-body text-[var(--vf-text)] select-text`}
                style={{
                  fontSize: `${preferences.fontSize}px`,
                  lineHeight: lineHeightValue,
                }}
              >
                <span
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  onClick={() => {
                    const textSel = typeof window !== "undefined" ? window.getSelection?.()?.toString() : "";
                    if (textSel && textSel.length > 0) return;
                    onToggleSelectVerse(verse);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggleSelectVerse(verse);
                    }
                  }}
                  className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vf-gold)]"
                >
                  {preferences.showVerseNumbers && (
                    <sup className="mr-2 font-sans text-[0.58em] font-semibold tracking-wide text-[var(--vf-muted-light)] select-none tabular-nums">
                      {verse.verse}
                    </sup>
                  )}
                  <span>{verse.text}</span>
                </span>

                {/* Whisper-quiet saved / note indicators */}
                {(bookmarked || hasNote) && (
                  <span className="inline-flex items-center gap-1 ml-2 align-middle">
                    {bookmarked && (
                      <Bookmark
                        className="inline h-3 w-3 text-[var(--vf-gold)]"
                        fill="currentColor"
                        aria-label="Bookmarked"
                      />
                    )}
                    {hasNote && (
                      <button
                        type="button"
                        onClick={() => onOpenNote(verse)}
                        aria-label="View or add note"
                        className="inline-flex items-center justify-center rounded-full p-0.5 text-[var(--vf-sage)] hover:bg-[var(--vf-surface)]"
                      >
                        <NotebookPen className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                )}
              </p>

              {/* Whisper Desktop Hover Micro-Actions */}
              <div className="hidden md:flex opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 absolute right-2 top-1.5 items-center gap-0.5 rounded-full vf-glass px-1.5 py-0.5 shadow-xs">
                <button
                  type="button"
                  title="Bookmark verse"
                  aria-label={`Bookmark ${verse.reference}`}
                  onClick={() => onQuickBookmark(verse)}
                  className="p-1.5 rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-gold)] transition-colors"
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    fill={bookmarked ? "currentColor" : "none"}
                  />
                </button>
                <button
                  type="button"
                  title="Copy with reference"
                  aria-label={`Copy ${verse.reference}`}
                  onClick={() => onQuickCopy(verse)}
                  className="p-1.5 rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Add note"
                  aria-label={`Add note to ${verse.reference}`}
                  onClick={() => onOpenNote(verse)}
                  className="p-1.5 rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-sage)] transition-colors"
                >
                  <NotebookPen className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
});

export default ChapterSection;
