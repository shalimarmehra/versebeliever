"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Copy,
  HeartHandshake,
  Image as ImageIcon,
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
import { usePrayers } from "@/hooks/usePrayers";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

export default function DailyVerseCard({ compact = false }) {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { addPrayer } = usePrayers();
  const { preferences } = useReadingPreferences();
  const hydrated = useIsHydrated();
  const { openVerseCardModal, showToast } = useAppShell();
  const [resolvedRemote, setResolvedRemote] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const baseDaily = useMemo(() => {
    const today = new Date();
    const index = getDeterministicDailyIndex(DAILY_VERSES.length, today, {
      utc: !hydrated,
    });
    const entry = DAILY_VERSES[index] || DAILY_VERSES[0];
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
      syncPassage: passage,
    };
  }, [activeTxId, hydrated]);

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
      className="relative overflow-hidden rounded-3xl vf-surface p-6 sm:p-8 shadow-[var(--vf-shadow-soft)] flex flex-col justify-between"
    >
      {/* Subtle ambient warmth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full opacity-25 blur-3xl"
        style={{ background: "var(--vf-gold)" }}
      />

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-text)]">
            <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
            Verse of the Day • {entry.theme}
          </span>
          <time className="text-xs text-[var(--vf-muted)]">
            {hydrated ? dateLabel : ""}
          </time>
        </div>

        <blockquote
          className={`font-scripture-newsreader text-[var(--vf-text)] leading-[1.65] ${
            compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-[1.65rem]"
          }`}
        >
          &ldquo;{passage.text}&rdquo;
        </blockquote>

        <HindiCompanionBlock
          bookId={entry.bookId}
          chapter={entry.chapter}
          verse={entry.verse}
          primaryTranslationId={activeTxId}
          compact={compact}
        />

        <div className="mt-4 flex items-center gap-2.5">
          <span className="h-px w-7 bg-[var(--vf-gold)]" />
          <cite className="not-italic text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vf-forest)]">
            {passage.reference} ({passage.translation})
            <HindiReferenceTag bookId={entry.bookId} chapter={entry.chapter} verse={entry.verse} prefix=" · " />
          </cite>
        </div>

        {!compact && entry.reflection && (
          <p className="mt-4 text-sm text-[var(--vf-muted)] leading-relaxed">
            {entry.reflection}
          </p>
        )}
      </div>

      {/* Actions (2x2 touch grid on mobile, inline strip on tablet/desktop) */}
      <div className="mt-6 pt-4 border-t border-[var(--vf-border)] space-y-2.5 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-2.5">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
            Copy
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--vf-muted)]" />
            Share
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            aria-pressed={saved}
            className={`inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border px-3.5 py-1.5 text-xs font-medium active:scale-[0.97] transition-all ${
              saved
                ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                : "border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5 text-[var(--vf-gold)]"
              fill={saved ? "currentColor" : "none"}
            />
            {saved ? "Saved" : "Bookmark"}
          </button>

          <button
            type="button"
            onClick={() => openVerseCardModal(passage.verses, passage.reference)}
            className="inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <ImageIcon className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
            Create Image
          </button>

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
            className="col-span-2 sm:col-span-1 inline-flex min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/70 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.97] transition-all"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
            Pray Back
          </button>
        </div>

        <Link
          href={`/read?book=${entry.bookId}&chapter=${entry.chapter}&verse=${entry.verse}`}
          className="inline-flex w-full sm:w-auto min-h-[40px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-2xl sm:rounded-none border border-[var(--vf-border)]/70 sm:border-0 bg-[var(--vf-bg)]/60 sm:bg-transparent text-xs font-semibold sm:font-medium text-[var(--vf-forest)] hover:underline px-3 py-1"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Read in Context
        </Link>
      </div>
    </section>
  );
}
