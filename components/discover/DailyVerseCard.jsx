"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  HeartHandshake,
  Image as ImageIcon,
  NotebookPen,
  RotateCcw,
  Share2,
  Sparkles,
} from "lucide-react";
import { DAILY_VERSES } from "@/data/dailyVerses";
import { buildPrayBackToJesusTemplate } from "@/data/jesusGloryData";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import {
  formatReadableDate,
  getDeterministicDailyIndex,
  makeVerseKey,
} from "@/lib/utils/verseKey";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { copyToClipboard, shareContent } from "@/lib/utils/share";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { usePrayers } from "@/hooks/usePrayers";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

export default function DailyVerseCard({ compact = false }) {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const { addPrayer } = usePrayers();
  const { preferences } = useReadingPreferences();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();
  const [verseOffset, setVerseOffset] = useState(0);
  const [resolvedRemote, setResolvedRemote] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const baseDaily = useMemo(() => {
    const today = new Date();
    const baseIndex = getDeterministicDailyIndex(DAILY_VERSES.length, today, {
      utc: !hydrated,
    });
    const len = DAILY_VERSES.length;
    const selectedIndex = (((baseIndex + verseOffset) % len) + len) % len;
    const entry = DAILY_VERSES[selectedIndex] || DAILY_VERSES[0];
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    const passage =
      getPassageFromDataset(entry, lookupTx, lookupOpts) ||
      getPassageFromDataset(entry, "ENGWEBP", lookupOpts);
    return {
      dateLabel: formatReadableDate(today),
      entry,
      selectedIndex,
      syncPassage: passage,
    };
  }, [activeTxId, hydrated, verseOffset]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    loadPassage(baseDaily.entry, {
      translation: activeTxId,
      sourceMode: preferences.dataSourceMode || "auto",
    }).then((res) => {
      if (!cancelled && res?.status === "ok") {
        setResolvedRemote({ txId: activeTxId, entryId: baseDaily.entry.id, passage: res });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, baseDaily.entry, hydrated, preferences.dataSourceMode]);

  const passage =
    resolvedRemote &&
    resolvedRemote.txId === activeTxId &&
    resolvedRemote.entryId === baseDaily.entry.id
      ? resolvedRemote.passage
      : baseDaily.syncPassage;

  const primaryVerse = passage?.verses?.[0] || null;
  const verseKey = primaryVerse
    ? primaryVerse.key
    : makeVerseKey({
        translation: activeTxId,
        bookId: baseDaily.entry.bookId,
        chapter: baseDaily.entry.chapter,
        verse: baseDaily.entry.verse,
      });

  if (!passage) return null;

  const { dateLabel, entry } = baseDaily;
  const saved = isBookmarked(verseKey);
  const verseNotes = primaryVerse ? getNotesForVerse(primaryVerse) : [];
  const isToday = verseOffset === 0;

  const handleCopy = async () => {
    const ok = await copyToClipboard(
      `"${passage.text}" — ${passage.reference} (${passage.translation || activeTxAbbr})`
    );
    if (ok) showToast(`Copied ${passage.reference}`);
  };

  const handleShare = async () => {
    const result = await shareContent({
      title: `Daily Verse — ${passage.reference}`,
      text: `"${passage.text}" — ${passage.reference} (${passage.translation || activeTxAbbr})`,
    });
    if (result.ok && result.method === "clipboard") {
      showToast("Copied daily verse to share");
    }
  };

  const handleBookmark = () => {
    if (!primaryVerse) return;
    const nowSaved = toggleBookmark(
      {
        ...primaryVerse,
        text: passage.text,
        reference: passage.reference,
      },
      { collectionId: "favorites" }
    );
    showToast(nowSaved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  return (
    <section
      aria-label="Verse of the Day"
      className="relative overflow-hidden rounded-3xl vf-surface p-4 sm:p-7 shadow-[var(--vf-shadow-soft)] flex flex-col justify-between h-full"
    >
      {/* Subtle ambient warmth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full opacity-25 blur-3xl"
        style={{ background: "var(--vf-gold)" }}
      />

      <div>
        {/* Header: Theme Badge + Date + Quick Verse Stepper */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 sm:mb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/30 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-text)] max-w-full">
            <Sparkles className="h-3 w-3 text-[var(--vf-gold)] shrink-0" />
            <span className="truncate">
              {isToday ? "Verse of the Day" : "Daily Treasury"} • {entry.theme}
            </span>
          </span>

          <div className="flex items-center gap-1.5 ml-auto">
            {isToday ? (
              <time className="text-[11px] sm:text-xs text-[var(--vf-muted)] mr-1">
                {hydrated ? dateLabel : ""}
              </time>
            ) : (
              <button
                type="button"
                onClick={() => setVerseOffset(0)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
              >
                <RotateCcw className="h-3 w-3 text-[var(--vf-gold)]" />
                <span>Today</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setVerseOffset((prev) => prev - 1)}
              aria-label="Previous daily verse"
              title="Previous verse"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setVerseOffset((prev) => prev + 1)}
              aria-label="Next daily verse"
              title="Next verse"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/85 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scripture Body (English + Bilingual Hindi Companion with complete endVerse) */}
        <blockquote
          className={`font-scripture-newsreader text-[var(--vf-text)] leading-[1.6] ${
            compact ? "text-lg sm:text-2xl" : "text-[1.22rem] sm:text-[1.58rem]"
          }`}
        >
          &ldquo;{passage.text}&rdquo;
        </blockquote>

        <HindiCompanionBlock
          bookId={entry.bookId}
          chapter={entry.chapter}
          verse={entry.verse}
          endVerse={entry.endVerse}
          primaryTranslationId={activeTxId}
          compact={compact}
        />

        <div className="mt-3.5 sm:mt-4 flex items-center gap-2.5">
          <span className="h-px w-6 sm:w-7 bg-[var(--vf-gold)] shrink-0" />
          <cite className="not-italic text-xs sm:text-sm font-semibold uppercase tracking-[0.11em] text-[var(--vf-forest)]">
            {passage.reference} ({passage.translation})
            <HindiReferenceTag
              bookId={entry.bookId}
              chapter={entry.chapter}
              verse={entry.verse}
              endVerse={entry.endVerse}
              prefix=" · "
              className="normal-case"
            />
          </cite>
        </div>

        {!compact && entry.reflection && (
          <div className="mt-3.5 sm:mt-4 rounded-2xl border border-[var(--vf-border)]/75 bg-[var(--vf-bg)]/55 px-3.5 py-2.5 space-y-0.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
              Heart Reflection
            </p>
            <p className="text-xs sm:text-sm text-[var(--vf-muted)] leading-relaxed">
              {entry.reflection}
            </p>
          </div>
        )}
      </div>

      {/* Actions: Utility Pills + Dual Primary CTAs */}
      <div className="mt-4 sm:mt-5 pt-3 sm:pt-4 border-t border-[var(--vf-border)] space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={handleBookmark}
            aria-pressed={saved}
            className={`shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs font-medium active:scale-[0.97] transition-all ${
              saved
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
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
            onClick={() => {
              if (!primaryVerse) return;
              openNoteModal(
                { ...primaryVerse, text: passage.text, reference: passage.reference },
                verseNotes[0] || null
              );
            }}
            className={`shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs font-medium active:scale-[0.97] transition-all ${
              verseNotes.length > 0
                ? "border-[var(--vf-sage)]/60 bg-[var(--vf-sage-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            <NotebookPen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
            <span>{verseNotes.length > 0 ? `Note (${verseNotes.length})` : "Note"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] sm:text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] sm:text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={() => openVerseCardModal(passage.verses, passage.reference)}
            className="shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 py-1 text-[11px] sm:text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <ImageIcon className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
            <span>Card</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              addPrayer({
                ...buildPrayBackToJesusTemplate({
                  reference: passage.reference,
                  text: passage.text,
                  jesusTitle: "Lord Jesus Christ",
                }),
                bookId: entry.bookId,
                chapter: entry.chapter,
                verse: entry.verse,
              });
              showToast(`Saved prayer from ${passage.reference}`);
            }}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
            <span>Pray Verse</span>
          </button>

          <Link
            href={`/read?book=${entry.bookId}&chapter=${entry.chapter}&verse=${entry.verse}`}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1.5 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>Read Context</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
