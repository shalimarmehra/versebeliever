"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  HeartHandshake,
  Image as ImageIcon,
  NotebookPen,
  RotateCcw,
} from "lucide-react";
import {
  DAILY_NAMES_OF_JESUS,
  buildPrayBackToJesusTemplate,
  getDailyJesusName,
} from "@/data/jesusGloryData";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { makeVerseKey } from "@/lib/bible/bibleReferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { usePrayers } from "@/hooks/usePrayers";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

export default function DailyJesusNameCard() {
  const hydrated = useIsHydrated();
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const { addPrayer } = usePrayers();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();
  const [nameOffset, setNameOffset] = useState(0);
  const [resolvedRemote, setResolvedRemote] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const baseDaily = useMemo(() => {
    const today = new Date();
    const todayEntry = getDailyJesusName(today, { utc: !hydrated });
    const baseIdx = Math.max(
      0,
      DAILY_NAMES_OF_JESUS.findIndex((item) => item.id === todayEntry.id)
    );
    const len = DAILY_NAMES_OF_JESUS.length;
    const selectedIdx = (((baseIdx + nameOffset) % len) + len) % len;
    const entry = DAILY_NAMES_OF_JESUS[selectedIdx] || todayEntry;

    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const opts = { skipCustom: !hydrated, skipClientCache: !hydrated };
    const spec = {
      bookId: entry.bookId,
      chapter: entry.chapter,
      verse: entry.verse,
      endVerse: entry.endVerse,
    };
    const passage =
      getPassageFromDataset(spec, lookupTx, opts) ||
      getPassageFromDataset(spec, "ENGWEBP", opts);
    return { entry, spec, selectedIdx, totalCount: len, syncPassage: passage };
  }, [activeTxId, hydrated, nameOffset]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    loadPassage(baseDaily.spec, {
      translation: activeTxId,
      sourceMode: preferences.dataSourceMode || "auto",
    }).then((res) => {
      if (!cancelled && res?.status === "ok") {
        setResolvedRemote({
          txId: activeTxId,
          entryId: baseDaily.entry.id,
          passage: res,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, baseDaily.entry.id, baseDaily.spec, hydrated, preferences.dataSourceMode]);

  const { entry, selectedIdx, totalCount, syncPassage } = baseDaily;
  const passage =
    resolvedRemote &&
    resolvedRemote.txId === activeTxId &&
    resolvedRemote.entryId === entry.id
      ? resolvedRemote.passage
      : syncPassage;

  if (!passage) return null;

  const primaryVerse = passage.verses?.[0] || null;
  const verseKey = primaryVerse
    ? primaryVerse.key
    : makeVerseKey({
        translation: activeTxId,
        bookId: entry.bookId,
        chapter: entry.chapter,
        verse: entry.verse,
      });
  const saved = isBookmarked(verseKey);
  const verseNotes = primaryVerse ? getNotesForVerse(primaryVerse.key) : [];
  const isToday = nameOffset === 0;

  const handlePrayBack = () => {
    addPrayer({
      ...buildPrayBackToJesusTemplate({
        reference: passage.reference,
        text: passage.text,
        jesusTitle: entry.name,
        prayerPrompt: entry.devotionLine,
      }),
      bookId: entry.bookId,
      chapter: entry.chapter,
      verse: entry.verse,
    });
    showToast(`Saved prayer lifting up ${entry.name}`);
  };

  return (
    <section
      aria-label="Name of Jesus Today"
      className="relative overflow-hidden rounded-3xl vf-card border border-[var(--vf-gold)]/55 p-4 sm:p-6 shadow-[var(--vf-shadow-soft)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -left-16 h-48 w-48 rounded-full opacity-20 blur-3xl"
        style={{ background: "var(--vf-gold)" }}
      />

      <div className="relative space-y-3.5 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-center lg:space-y-0">
        <div className="lg:col-span-8 space-y-2.5 sm:space-y-3">
          {/* Header Row: Badge + Stepper Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-text)]">
                <Crown className="h-3 w-3 text-[var(--vf-gold)] shrink-0" />
                <span>{isToday ? "Name of Jesus Today" : "Names of Jesus"}</span>
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-[var(--vf-muted)] truncate">
                {entry.hebrewOrGreek}
              </span>
            </div>

            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              {!isToday && (
                <button
                  type="button"
                  onClick={() => setNameOffset(0)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                >
                  <RotateCcw className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>Today</span>
                </button>
              )}
              <span className="text-[11px] text-[var(--vf-muted)] tabular-nums px-1">
                {selectedIdx + 1}/{totalCount}
              </span>
              <button
                type="button"
                onClick={() => setNameOffset((prev) => prev - 1)}
                aria-label="Previous name of Jesus"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setNameOffset((prev) => prev + 1)}
                aria-label="Next name of Jesus"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] leading-tight">
              {entry.name}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] mt-1 leading-relaxed">
              {entry.meaning}
            </p>
          </div>

          <blockquote className="font-scripture-newsreader text-base sm:text-lg leading-relaxed text-[var(--vf-text)] border-l-2 border-[var(--vf-gold)] pl-3.5">
            &ldquo;{passage.text}&rdquo;
          </blockquote>

          <HindiCompanionBlock
            bookId={entry.bookId}
            chapter={entry.chapter}
            verse={entry.verse}
            endVerse={entry.endVerse}
            primaryTranslationId={activeTxId}
            compact
            showReference={false}
          />

          <p className="text-xs text-[var(--vf-muted)] leading-relaxed">
            <strong className="font-semibold text-[var(--vf-forest)]">
              {passage.reference} ({passage.translation || activeTxAbbr})
              <HindiReferenceTag
                bookId={entry.bookId}
                chapter={entry.chapter}
                verse={entry.verse}
                endVerse={entry.endVerse}
                prefix=" · "
              />
            </strong>{" "}
            — {entry.devotionLine}
          </p>
        </div>

        {/* Actions Column / Mobile Action Strip */}
        <div className="lg:col-span-4 flex flex-col gap-2 pt-2 border-t border-[var(--vf-border)] lg:border-t-0 lg:pt-0">
          <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5 lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0">
            <button
              type="button"
              onClick={handlePrayBack}
              className="shrink-0 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-gold)]/50 bg-[var(--vf-gold-soft)]/70 px-3 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <HeartHandshake className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
              <span>Pray</span>
            </button>

            <button
              type="button"
              aria-pressed={saved}
              onClick={() => {
                if (!primaryVerse) return;
                const nowSaved = toggleBookmark(
                  { ...primaryVerse, text: passage.text, reference: passage.reference },
                  { collectionId: "favorites" }
                );
                showToast(nowSaved ? `Saved ${passage.reference}` : "Removed bookmark");
              }}
              className={`shrink-0 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium active:scale-95 transition-all ${
                saved
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0"
                fill={saved ? "currentColor" : "none"}
              />
              <span>{saved ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!primaryVerse) return;
                openNoteModal(
                  {
                    ...primaryVerse,
                    text: `${entry.name}: ${passage.text}`,
                    reference: passage.reference,
                  },
                  verseNotes[0] || null
                );
              }}
              className={`shrink-0 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium active:scale-95 transition-all ${
                verseNotes.length > 0
                  ? "border-[var(--vf-sage)]/60 bg-[var(--vf-sage-soft)] text-[var(--vf-text)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5 text-[var(--vf-sage)] shrink-0" />
              <span>{verseNotes.length > 0 ? `Note (${verseNotes.length})` : "Note"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openVerseCardModal(passage.verses, passage.reference, {
                  defaultTemplateId: "evening-sanctuary",
                  defaultFormatId: "story",
                  defaultGreeting: `Glory to ${entry.name}`,
                })
              }
              className="shrink-0 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <ImageIcon className="h-3.5 w-3.5 text-[var(--vf-sage)] shrink-0" />
              <span>Card</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const ok = await copyToClipboard(
                  `${entry.name} — "${passage.text}" (${passage.reference})`
                );
                if (ok) showToast(`Copied ${entry.name}`);
              }}
              className="shrink-0 lg:col-span-2 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <Copy className="h-3.5 w-3.5 text-[var(--vf-muted)] shrink-0" />
              <span>Copy</span>
            </button>
          </div>

          <Link
            href={`/read?book=${entry.bookId}&chapter=${entry.chapter}&verse=${entry.verse}`}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs sm:text-sm font-semibold hover:opacity-95 active:scale-[0.99] transition-all"
          >
            <BookOpen className="h-4 w-4" />
            <span>Read Chapter in Context</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
