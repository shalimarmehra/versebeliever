"use client";

import { memo, useMemo, useState } from "react";
import {
  BookMarked,
  Bookmark,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  NotebookPen,
  Volume2,
} from "lucide-react";

const FOOTNOTE_LETTERS = "abcdefghijklmnopqrstuvwxyz";

function getFootnoteMarker(index) {
  if (index < FOOTNOTE_LETTERS.length) return FOOTNOTE_LETTERS[index];
  return `n${index + 1}`;
}

const ChapterSection = memo(function ChapterSection({
  section,
  isFirst,
  preferences,
  selectedKeys,
  highlightedVerseKey,
  audioActiveVerseKey = null,
  isBookmarked,
  getHighlight,
  hasNotesForVerse,
  isCompleted,
  onToggleCompleted,
  onToggleSelectVerse,
  onQuickBookmark,
  onQuickCopy,
  onOpenNote,
  onStartAudio,
  onOpenCompareChapter,
}) {
  const [footnotesOpen, setFootnotesOpen] = useState(false);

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

  const isProse = preferences.readingLayout === "prose";
  const showRedLetter = preferences.redLetter !== false;
  const showFootnotes = preferences.showFootnotes !== false;

  const { estMinutes, savedCount, notesCount, highlightsCount, footnotesList, markerByVerse } =
    useMemo(() => {
      let words = 0;
      let saved = 0;
      let noted = 0;
      let highlighted = 0;
      const fNotes = [];
      const markers = new Map();

      for (const v of section.verses || []) {
        words += String(v.text || "").split(/\s+/).filter(Boolean).length;
        if (isBookmarked(v.key)) saved += 1;
        if (hasNotesForVerse(v.key)) noted += 1;
        if (getHighlight(v.key)) highlighted += 1;

        if (Array.isArray(v.footnotes) && v.footnotes.length > 0) {
          const verseMarkers = [];
          for (const noteText of v.footnotes) {
            const label = getFootnoteMarker(fNotes.length);
            verseMarkers.push(label);
            fNotes.push({
              id: `${v.key}:fn:${fNotes.length}`,
              marker: label,
              verse: v.verse,
              reference: v.reference,
              text: noteText,
            });
          }
          markers.set(v.verse, verseMarkers);
        }
      }

      return {
        estMinutes: Math.max(1, Math.round(words / 185)),
        savedCount: saved,
        notesCount: noted,
        highlightsCount: highlighted,
        footnotesList: fNotes,
        markerByVerse: markers,
      };
    }, [getHighlight, hasNotesForVerse, isBookmarked, section.verses]);

  const handleOpenFootnoteDrawer = (e) => {
    e?.stopPropagation?.();
    setFootnotesOpen(true);
    const drawer = document.getElementById(
      `footnotes-${section.book.id}-${section.chapter}`
    );
    if (drawer) {
      setTimeout(() => drawer.scrollIntoView({ behavior: "smooth", block: "nearest" }), 40);
    }
  };

  return (
    <article
      data-chapter-section={`${section.book.id}:${section.chapter}`}
      aria-label={`${section.book.name} Chapter ${section.chapter}`}
      className={
        isFirst
          ? "scroll-mt-28 pt-6 sm:pt-12 pb-5 sm:pb-6"
          : "vf-chapter-auto scroll-mt-28 pt-5 sm:pt-10 pb-5 sm:pb-6"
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
        <header className="mb-6 sm:mb-10 space-y-3 border-b border-[var(--vf-border)]/70 pb-4 sm:pb-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--vf-gold)]">
                {section.book.category} · {section.book.name} ({section.translation}) · Ch.{" "}
                {section.chapter}/{section.book.chapters} · ~{estMinutes} min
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
              className={`shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs active:scale-95 transition-all ${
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
          </div>

          {/* Quick Chapter Actions + Personal Study Margin Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {onStartAudio && (
                <button
                  type="button"
                  onClick={() => onStartAudio(section)}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Volume2 className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>Listen</span>
                </button>
              )}

              {onOpenCompareChapter && (
                <button
                  type="button"
                  onClick={() => onOpenCompareChapter(section)}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Columns2 className="h-3 w-3 text-[var(--vf-sage)]" />
                  <span>Compare</span>
                </button>
              )}

              {showFootnotes && footnotesList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFootnotesOpen((p) => !p)}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <BookMarked className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>{footnotesList.length} notes</span>
                </button>
              )}
            </div>

            {(savedCount > 0 || highlightsCount > 0 || notesCount > 0) && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--vf-muted)]">
                {highlightsCount > 0 && <span>{highlightsCount} highlighted</span>}
                {savedCount > 0 && <span>{savedCount} saved</span>}
                {notesCount > 0 && <span>{notesCount} {notesCount === 1 ? "note" : "notes"}</span>}
              </div>
            )}
          </div>
        </header>
      )}

      {/* Scripture Body: Verse-by-Verse or Continuous Prose Flow */}
      {isProse ? (
        <div
          className={`${fontClass} vf-scripture-body select-text`}
          style={{
            fontSize: `${preferences.fontSize}px`,
            lineHeight: lineHeightValue,
          }}
        >
          <p className="vf-drop-cap text-[var(--vf-text)]">
            {section.verses.map((verse) => {
              const selected = selectedKeys.has(verse.key);
              const bookmarked = isBookmarked(verse.key);
              const highlight = getHighlight(verse.key);
              const hasNote = hasNotesForVerse(verse.key);
              const isTargetPulse = highlightedVerseKey === verse.key;
              const isAudioActive = audioActiveVerseKey === verse.key;
              const markers = showFootnotes ? markerByVerse.get(verse.verse) : null;
              const isJesusWords = showRedLetter && verse.wordsOfJesus;

              return (
                <span
                  key={verse.key}
                  id={`verse-${verse.bookId}-${verse.chapter}-${verse.verse}`}
                  data-verse-observer={`${verse.bookId}:${verse.chapter}:${verse.verse}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  onClick={() => {
                    const textSel =
                      typeof window !== "undefined" ? window.getSelection?.()?.toString() : "";
                    if (textSel && textSel.length > 0) return;
                    onToggleSelectVerse(verse);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onToggleSelectVerse(verse);
                    }
                  }}
                  className={`scroll-mt-32 cursor-pointer rounded px-0.5 py-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vf-gold)] ${
                    selected
                      ? "bg-[var(--vf-gold-soft)] underline decoration-[var(--vf-gold)]/70 decoration-2 underline-offset-4"
                      : isAudioActive
                      ? "bg-[var(--vf-sage-soft)] ring-1 ring-[var(--vf-sage)]/55"
                      : highlight
                      ? `hl-${highlight.color}`
                      : "hover:bg-[var(--vf-surface)]/45"
                  } ${isTargetPulse ? "ring-1 ring-[var(--vf-gold)] bg-[var(--vf-gold-soft)]" : ""}`}
                >
                  {preferences.showVerseNumbers && (
                    <sup className="mr-1 font-sans text-[0.58em] font-semibold tracking-wide text-[var(--vf-muted-light)] select-none tabular-nums">
                      {verse.verse}
                    </sup>
                  )}
                  <span className={isJesusWords ? "vf-jesus-words" : undefined}>
                    {verse.text}
                  </span>
                  {markers &&
                    markers.map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={handleOpenFootnoteDrawer}
                        aria-label={`View translator note ${label} for verse ${verse.verse}`}
                        className="ml-0.5 align-super font-sans text-[0.56em] font-semibold text-[var(--vf-gold)] hover:underline px-0.5"
                      >
                        [{label}]
                      </button>
                    ))}
                  {(bookmarked || hasNote) && (
                    <span className="inline-flex items-center gap-0.5 ml-1 align-middle">
                      {bookmarked && (
                        <Bookmark
                          className="inline h-2.5 w-2.5 text-[var(--vf-gold)]"
                          fill="currentColor"
                          aria-label="Bookmarked"
                        />
                      )}
                      {hasNote && (
                        <NotebookPen
                          className="inline h-2.5 w-2.5 text-[var(--vf-sage)]"
                          aria-label="Has note"
                        />
                      )}
                    </span>
                  )}{" "}
                </span>
              );
            })}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5 sm:space-y-2">
          {section.verses.map((verse) => {
            const selected = selectedKeys.has(verse.key);
            const bookmarked = isBookmarked(verse.key);
            const highlight = getHighlight(verse.key);
            const hasNote = hasNotesForVerse(verse.key);
            const isTargetPulse = highlightedVerseKey === verse.key;
            const isAudioActive = audioActiveVerseKey === verse.key;
            const markers = showFootnotes ? markerByVerse.get(verse.verse) : null;
            const isJesusWords = showRedLetter && verse.wordsOfJesus;

            return (
              <div
                key={verse.key}
                id={`verse-${verse.bookId}-${verse.chapter}-${verse.verse}`}
                data-verse-observer={`${verse.bookId}:${verse.chapter}:${verse.verse}`}
                className={`group relative scroll-mt-32 rounded-xl -mx-2.5 sm:-mx-3.5 px-2.5 sm:px-3.5 py-2 transition-colors duration-150 ${
                  selected
                    ? "bg-[var(--vf-gold-soft)] border-l-2 border-[var(--vf-gold)] pl-3 sm:pl-4"
                    : isAudioActive
                    ? "bg-[var(--vf-sage-soft)]/70 ring-1 ring-[var(--vf-sage)]/55"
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
                      const textSel =
                        typeof window !== "undefined" ? window.getSelection?.()?.toString() : "";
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
                    <span className={isJesusWords ? "vf-jesus-words" : undefined}>
                      {verse.text}
                    </span>
                  </span>

                  {markers &&
                    markers.map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={handleOpenFootnoteDrawer}
                        aria-label={`View translator note ${label} for verse ${verse.verse}`}
                        className="ml-1 align-super font-sans text-[0.56em] font-semibold text-[var(--vf-gold)] hover:underline px-0.5"
                      >
                        [{label}]
                      </button>
                    ))}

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
      )}

      {/* Collapsible Chapter Study & Translator Footnotes */}
      {showFootnotes && footnotesList.length > 0 && (
        <div
          id={`footnotes-${section.book.id}-${section.chapter}`}
          className="mt-7 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/40 overflow-hidden"
        >
          <button
            type="button"
            aria-expanded={footnotesOpen}
            onClick={() => setFootnotesOpen((p) => !p)}
            className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-xs font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <BookMarked className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              Study &amp; Translator Footnotes ({footnotesList.length})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--vf-muted)] transition-transform ${
                footnotesOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {footnotesOpen && (
            <div className="border-t border-[var(--vf-border)] px-4 py-3 space-y-2 bg-[var(--vf-bg)]/45">
              {footnotesList.map((fn) => (
                <div key={fn.id} className="text-xs leading-relaxed text-[var(--vf-text-soft)]">
                  <span className="font-semibold text-[var(--vf-gold)] mr-1.5">
                    [{fn.marker}]
                  </span>
                  <span className="font-medium text-[var(--vf-forest)] mr-1.5">
                    v.{fn.verse}:
                  </span>
                  <span>{fn.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtle Chapter Closing Footer */}
      <footer className="mt-6 pt-4 border-t border-[var(--vf-border)]/60 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--vf-muted)]">
        <span>
          {section.book.name} {section.chapter} · {section.verses.length} verses
        </span>
        <button
          type="button"
          onClick={() =>
            onToggleCompleted(section.book.id, section.chapter, !isCompleted)
          }
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
            isCompleted
              ? "border-[var(--vf-sage)]/50 bg-[var(--vf-sage-soft)] text-[var(--vf-text)]"
              : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/65 text-[var(--vf-text-soft)] hover:border-[var(--vf-gold)]"
          }`}
        >
          <Check className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
          <span>{isCompleted ? "Chapter Completed" : "Mark Chapter Complete"}</span>
        </button>
      </footer>
    </article>
  );
});

export default ChapterSection;
