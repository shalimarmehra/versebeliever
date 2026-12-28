"use client";

import { memo, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookMarked,
  Bookmark,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  Crown,
  Languages,
  Link2,
  NotebookPen,
  Sparkles,
  Volume2,
} from "lucide-react";
import { BIBLE_BOOK_GUIDE_MAP } from "@/data/bibleBooksGuide";
import { CHAPTER_DOXOLOGIES } from "@/data/jesusGloryData";
import { getCrossReferencesForVerse } from "@/data/crossReferences";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { getHindiBookName } from "@/data/hindiBookNames";
import { HindiCompanionBlock } from "@/components/shared/HindiCompanionBlock";

const FOOTNOTE_LETTERS = "abcdefghijklmnopqrstuvwxyz";

function getFootnoteMarker(index) {
  if (index < FOOTNOTE_LETTERS.length) return FOOTNOTE_LETTERS[index];
  return `n${index + 1}`;
}

const ChapterSection = memo(function ChapterSection({
  section,
  companionSection = null,
  showHindi = false,
  isPrimaryHindi = false,
  onToggleHindi,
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
  onOpenDetails,
  onStartAudio,
  onOpenCompareChapter,
}) {
  const [footnotesOpen, setFootnotesOpen] = useState(false);
  const [chapterXrefsOpen, setChapterXrefsOpen] = useState(false);
  const [expandedXrefKey, setExpandedXrefKey] = useState(null);
  const [christNoteOpen, setChristNoteOpen] = useState(false);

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
  const hindiBook = useMemo(() => getHindiBookName(section.book.id), [section.book.id]);
  const bookGuide = useMemo(() => BIBLE_BOOK_GUIDE_MAP[section.book.id] || null, [section.book.id]);
  const chapterDoxology = useMemo(
    () => CHAPTER_DOXOLOGIES[(section.chapter + (section.book.order || 1)) % CHAPTER_DOXOLOGIES.length],
    [section.book.order, section.chapter]
  );
  const hindiFontSize = Math.max(15, Math.round((preferences.fontSize || 20) * 0.88));

  const companionByVerse = useMemo(() => {
    const map = new Map();
    if (!showHindi || !Array.isArray(companionSection?.verses)) return map;
    for (const cv of companionSection.verses) {
      map.set(Number(cv.verse), cv);
    }
    return map;
  }, [companionSection?.verses, showHindi]);

  const {
    estMinutes,
    savedCount,
    notesCount,
    highlightsCount,
    footnotesList,
    markerByVerse,
    xrefsByVerse,
    chapterXrefEntries,
  } =
    useMemo(() => {
      let words = 0;
      let saved = 0;
      let noted = 0;
      let highlighted = 0;
      const fNotes = [];
      const markers = new Map();
      const xrefMap = new Map();
      const xrefEntries = [];

      for (const v of section.verses || []) {
        words += String(v.text || "").split(/\s+/).filter(Boolean).length;
        if (isBookmarked(v.key)) saved += 1;
        if (hasNotesForVerse(v.key)) noted += 1;
        if (getHighlight(v.key)) highlighted += 1;

        const vXrefs = getCrossReferencesForVerse(section.book.id, section.chapter, v.verse);
        if (vXrefs.length > 0) {
          xrefMap.set(v.verse, vXrefs);
          xrefEntries.push({
            verse: v.verse,
            key: v.key,
            verseObj: v,
            xrefs: vXrefs,
          });
        }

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
        xrefsByVerse: xrefMap,
        chapterXrefEntries: xrefEntries,
      };
    }, [getHighlight, hasNotesForVerse, isBookmarked, section.book.id, section.chapter, section.verses]);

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

  const handleToggleChapterXrefDrawer = () => {
    setChapterXrefsOpen((prev) => {
      const next = !prev;
      if (next) {
        const el = document.getElementById(
          `crossrefs-${section.book.id}-${section.chapter}`
        );
        if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "nearest" }), 40);
      }
      return next;
    });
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
                {section.book.category} · {section.book.name} ({section.translation})
                {showHindi && !isPrimaryHindi && hindiBook?.name ? ` · ${hindiBook.name}` : ""} · Ch.{" "}
                {section.chapter}/{section.book.chapters} · ~{estMinutes} min
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-2">
                <h2 className="font-serif-display text-3xl sm:text-[2.5rem] font-normal tracking-tight text-[var(--vf-text)] leading-none">
                  Chapter {section.chapter}
                </h2>
                {showHindi && hindiBook?.name && !isPrimaryHindi && (
                  <span
                    lang="hi"
                    className="font-scripture-hindi text-base sm:text-lg font-medium text-[var(--vf-muted)]"
                  >
                    {hindiBook.name} {section.chapter} · हिन्दी
                  </span>
                )}
              </div>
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
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-[11px] font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Volume2 className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>Listen</span>
                </button>
              )}

              {onOpenCompareChapter && (
                <button
                  type="button"
                  onClick={() => onOpenCompareChapter(section)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-[11px] font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <Columns2 className="h-3 w-3 text-[var(--vf-sage)]" />
                  <span>Compare</span>
                </button>
              )}

              {onToggleHindi && (
                <button
                  type="button"
                  aria-pressed={showHindi}
                  onClick={onToggleHindi}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                    showHindi
                      ? "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/70 text-[var(--vf-text)]"
                      : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Languages className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>{isPrimaryHindi ? "English" : "अ हिन्दी"}</span>
                </button>
              )}

              {showFootnotes && footnotesList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFootnotesOpen((p) => !p)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 px-3 py-1 text-[11px] font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                >
                  <BookMarked className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>{footnotesList.length} notes</span>
                </button>
              )}

              {chapterXrefEntries.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleChapterXrefDrawer}
                  aria-expanded={chapterXrefsOpen}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                    chapterXrefsOpen
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                      : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  <Link2 className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>{chapterXrefEntries.length} cross-refs</span>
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

          {showHindi && companionSection?.status === "unavailable" && (
            <p className="text-[11px] italic text-[var(--vf-muted)]">
              {isPrimaryHindi
                ? "English companion text loads when online."
                : "हिन्दी (IRV) for this non-sample chapter loads automatically when online."}
            </p>
          )}

          {section.chapter === 1 && bookGuide?.christConnection && (
            <div className="pt-1">
              <button
                type="button"
                aria-expanded={christNoteOpen}
                onClick={() => setChristNoteOpen((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 px-3 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
              >
                <Crown className="h-3 w-3 text-[var(--vf-gold)]" />
                <span>How {section.book.name} Points to Jesus</span>
                <ChevronDown
                  className={`h-3 w-3 text-[var(--vf-muted)] transition-transform ${
                    christNoteOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {christNoteOpen && (
                <div className="mt-2.5 rounded-2xl border border-[var(--vf-gold)]/35 bg-[var(--vf-surface)]/55 p-3.5 text-xs space-y-1.5 vf-animate-fade">
                  <p className="text-[var(--vf-text)] leading-relaxed">
                    <strong className="text-[var(--vf-forest)]">Christ Connection:</strong>{" "}
                    {bookGuide.christConnection}
                  </p>
                  <p className="text-[var(--vf-muted)]">{bookGuide.oneLineTheme}</p>
                  <Link
                    href={`/study?book=${section.book.id}`}
                    className="inline-block font-medium text-[var(--vf-forest)] hover:underline"
                  >
                    Open Full Book Outline →
                  </Link>
                </div>
              )}
            </div>
          )}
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

          {showHindi && companionSection?.status === "ok" && companionByVerse.size > 0 && (
            <div className="mt-7 pt-5 border-t border-[var(--vf-border)]/70 space-y-2.5">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--vf-gold)]">
                {isPrimaryHindi
                  ? `English · WEB — ${section.book.name} ${section.chapter}`
                  : `हिन्दी · IRV — ${hindiBook?.name || section.book.name} ${section.chapter}`}
              </p>
              <p
                lang={isPrimaryHindi ? "en" : "hi"}
                className={`${isPrimaryHindi ? fontClass : "font-scripture-hindi"} text-[var(--vf-text-soft)]`}
                style={{ fontSize: `${hindiFontSize}px`, lineHeight: lineHeightValue }}
              >
                {section.verses.map((verse) => {
                  const compVerse = companionByVerse.get(Number(verse.verse));
                  if (!compVerse?.text) return null;
                  const selected = selectedKeys.has(verse.key);
                  const isCompJesus = showRedLetter && Boolean(compVerse.wordsOfJesus);
                  return (
                    <span
                      key={`${verse.key}:hi`}
                      onClick={() => {
                        const textSel =
                          typeof window !== "undefined" ? window.getSelection?.()?.toString() : "";
                        if (textSel && textSel.length > 0) return;
                        onToggleSelectVerse(verse);
                      }}
                      className={`cursor-pointer rounded px-0.5 py-0.5 transition-colors ${
                        selected ? "bg-[var(--vf-gold-soft)]" : "hover:bg-[var(--vf-surface)]/45"
                      }`}
                    >
                      {preferences.showVerseNumbers && (
                        <sup className="mr-1 font-sans text-[0.58em] font-semibold text-[var(--vf-muted-light)] select-none tabular-nums">
                          {verse.verse}
                        </sup>
                      )}
                      <span className={isCompJesus ? "vf-jesus-words" : undefined}>
                        {compVerse.text}
                      </span>{" "}
                    </span>
                  );
                })}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1.5 sm:space-y-2">
          {isFirst && selectedKeys.size === 0 && (
            <p className="md:hidden pb-1 text-[11px] text-[var(--vf-muted)]">
              Tap any verse to save, highlight, compare, or add a personal note.
            </p>
          )}
          {section.verses.map((verse) => {
            const selected = selectedKeys.has(verse.key);
            const bookmarked = isBookmarked(verse.key);
            const highlight = getHighlight(verse.key);
            const hasNote = hasNotesForVerse(verse.key);
            const isTargetPulse = highlightedVerseKey === verse.key;
            const isAudioActive = audioActiveVerseKey === verse.key;
            const markers = showFootnotes ? markerByVerse.get(verse.verse) : null;
            const isJesusWords = showRedLetter && verse.wordsOfJesus;
            const verseXrefs = xrefsByVerse.get(verse.verse) || [];
            const xrefOpen = expandedXrefKey === verse.key;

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

                  {/* Whisper-quiet saved / note / cross-ref indicators */}
                  {(bookmarked || hasNote || verseXrefs.length > 0) && (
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
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenNote(verse);
                          }}
                          aria-label="View or add note"
                          className="inline-flex items-center justify-center rounded-full p-0.5 text-[var(--vf-sage)] hover:bg-[var(--vf-surface)]"
                        >
                          <NotebookPen className="h-3 w-3" />
                        </button>
                      )}
                      {verseXrefs.length > 0 && (
                        <button
                          type="button"
                          aria-expanded={xrefOpen}
                          aria-label={`View ${verseXrefs.length} cross-references for ${verse.reference}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedXrefKey((prev) =>
                              prev === verse.key ? null : verse.key
                            );
                          }}
                          className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 font-sans text-[10px] font-medium transition-colors ${
                            xrefOpen
                              ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                              : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                          }`}
                        >
                          <Link2 className="h-2.5 w-2.5 text-[var(--vf-gold)]" />
                          <span>{verseXrefs.length}</span>
                        </button>
                      )}
                    </span>
                  )}
                </p>

                {xrefOpen && verseXrefs.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 rounded-2xl border border-[var(--vf-gold)]/40 bg-[var(--vf-surface)]/65 p-3 space-y-2 vf-animate-fade"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--vf-text)]">
                        <Link2 className="h-3 w-3 text-[var(--vf-gold)] shrink-0" />
                        <span>{verseXrefs[0].theme}</span>
                      </span>
                      {onOpenDetails && (
                        <button
                          type="button"
                          onClick={() => onOpenDetails(verse)}
                          className="text-[11px] font-medium text-[var(--vf-forest)] hover:underline"
                        >
                          Preview All →
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {verseXrefs.map((xref) => {
                        const xrefLabel = formatVerseReference(xref);
                        return (
                          <Link
                            key={`${xref.bookId}:${xref.chapter}:${xref.verse}`}
                            href={`/read?book=${xref.bookId}&chapter=${xref.chapter}&verse=${xref.verse}`}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                          >
                            <span className="text-[var(--vf-forest)] font-semibold">
                              {xrefLabel}
                            </span>
                            <span className="text-[var(--vf-muted)] truncate max-w-[165px]">
                              · {xref.label}
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-[var(--vf-gold)] shrink-0" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showHindi && (() => {
                  const compVerse = companionByVerse.get(Number(verse.verse));
                  if (compVerse?.text) {
                    const isCompJesus = showRedLetter && Boolean(compVerse.wordsOfJesus);
                    return (
                      <p
                        lang={isPrimaryHindi ? "en" : "hi"}
                        onClick={() => {
                          const textSel =
                            typeof window !== "undefined" ? window.getSelection?.()?.toString() : "";
                          if (textSel && textSel.length > 0) return;
                          onToggleSelectVerse(verse);
                        }}
                        className={`mt-1.5 border-l-2 border-[var(--vf-gold)]/35 pl-3 cursor-pointer select-text ${
                          isPrimaryHindi ? fontClass : "font-scripture-hindi"
                        } ${
                          isCompJesus ? "vf-jesus-words" : "text-[var(--vf-text-soft)]"
                        }`}
                        style={{
                          fontSize: `${hindiFontSize}px`,
                          lineHeight: Math.max(1.68, lineHeightValue - 0.08),
                        }}
                      >
                        {preferences.showVerseNumbers && (
                          <span className="mr-1.5 font-sans text-[11px] font-semibold text-[var(--vf-muted-light)] select-none tabular-nums">
                            {verse.verse}
                          </span>
                        )}
                        {compVerse.text}
                      </p>
                    );
                  }
                  if (companionSection?.status === "loading") {
                    return (
                      <div
                        aria-hidden="true"
                        className="mt-2 ml-3 h-3 w-4/5 rounded-full bg-[var(--vf-border-strong)]/30 animate-pulse"
                      />
                    );
                  }
                  return null;
                })()}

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

      {/* Collapsible Chapter Cross-References Drawer (available in both Verse & Prose layouts) */}
      {chapterXrefEntries.length > 0 && (
        <div
          id={`crossrefs-${section.book.id}-${section.chapter}`}
          className="mt-6 rounded-2xl border border-[var(--vf-gold)]/35 bg-[var(--vf-surface)]/40 overflow-hidden"
        >
          <button
            type="button"
            aria-expanded={chapterXrefsOpen}
            onClick={() => setChapterXrefsOpen((p) => !p)}
            className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-xs font-medium text-[var(--vf-text-soft)] hover:text-[var(--vf-text)] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              Connected Scripture Cross-References ({chapterXrefEntries.length}{" "}
              {chapterXrefEntries.length === 1 ? "verse" : "verses"})
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--vf-muted)] transition-transform ${
                chapterXrefsOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {chapterXrefsOpen && (
            <div className="border-t border-[var(--vf-border)] px-4 py-3 space-y-3 bg-[var(--vf-bg)]/45">
              {chapterXrefEntries.map((entry) => (
                <div key={entry.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--vf-forest)]">
                      Verse {entry.verse} ·{" "}
                      <span className="font-normal text-[var(--vf-muted)]">
                        {entry.xrefs[0].theme}
                      </span>
                    </span>
                    {onOpenDetails && (
                      <button
                        type="button"
                        onClick={() => onOpenDetails(entry.verseObj)}
                        className="text-[11px] font-medium text-[var(--vf-gold)] hover:underline"
                      >
                        Compare Full Verse →
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {entry.xrefs.map((xref) => (
                      <Link
                        key={`${entry.key}:${xref.bookId}:${xref.chapter}:${xref.verse}`}
                        href={`/read?book=${xref.bookId}&chapter=${xref.chapter}&verse=${xref.verse}`}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
                      >
                        <span className="font-medium text-[var(--vf-forest)]">
                          {formatVerseReference(xref)}
                        </span>
                        <span className="text-[var(--vf-muted)] truncate max-w-[175px]">
                          · {xref.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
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
      <footer className="mt-6 pt-4 border-t border-[var(--vf-border)]/60 space-y-3 text-xs text-[var(--vf-muted)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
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
        </div>

        {isCompleted && chapterDoxology && (
          <div className="rounded-2xl border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/35 p-3.5 space-y-1.5 vf-animate-fade">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
              <Sparkles className="h-3 w-3" />
              Pause &amp; Praise Jesus · {chapterDoxology.reference}
            </span>
            <p className="font-scripture-newsreader text-sm italic text-[var(--vf-text)]">
              &ldquo;{chapterDoxology.praiseLine}&rdquo;
            </p>
            {showHindi && (
              <HindiCompanionBlock
                bookId={chapterDoxology.bookId}
                chapter={chapterDoxology.chapter}
                verse={chapterDoxology.verse}
                endVerse={chapterDoxology.endVerse}
                compact
                forceShow
              />
            )}
          </div>
        )}
      </footer>
    </article>
  );
});

export default ChapterSection;
