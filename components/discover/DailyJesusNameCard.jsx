"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  BookOpen,
  Crown,
  HeartHandshake,
  Image as ImageIcon,
  Play,
  Trophy,
} from "lucide-react";
import {
  buildPrayBackToJesusTemplate,
  getDailyJesusName,
} from "@/data/jesusGloryData";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { makeVerseKey } from "@/lib/bible/bibleReferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useCompetitionPrep } from "@/hooks/useCompetitionPrep";
import { usePrayers } from "@/hooks/usePrayers";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

export default function DailyJesusNameCard() {
  const hydrated = useIsHydrated();
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { importVersesBatch } = useCompetitionPrep();
  const { addPrayer } = usePrayers();
  const { openVerseCardModal, showToast } = useAppShell();
  const [resolvedRemote, setResolvedRemote] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const baseDaily = useMemo(() => {
    const today = new Date();
    const entry = getDailyJesusName(today, { utc: !hydrated });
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
    return { entry, spec, syncPassage: passage };
  }, [activeTxId, hydrated]);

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

  const { entry, spec, syncPassage } = baseDaily;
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

  const handleAddToComp = () => {
    const res = importVersesBatch([
      {
        bookId: entry.bookId,
        bookName: passage.book?.name || entry.bookId,
        chapter: entry.chapter,
        verse: entry.verse,
        reference: passage.reference,
        text: passage.text,
      },
    ]);
    const added = res.addedNew + res.enabledExisting;
    showToast(
      added > 0
        ? `Added ${passage.reference} to Competition Sheet`
        : `${passage.reference} is already in Competition Sheet`
    );
  };

  return (
    <section
      aria-label="Name of Jesus Today"
      className="relative overflow-hidden rounded-3xl vf-card border border-[var(--vf-gold)]/55 p-5 sm:p-7 shadow-[var(--vf-shadow-soft)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -left-16 h-48 w-48 rounded-full opacity-20 blur-3xl"
        style={{ background: "var(--vf-gold)" }}
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/45 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-text)]">
              <Crown className="h-3 w-3 text-[var(--vf-gold)]" />
              Name of Jesus Today
            </span>
            <span className="text-xs font-medium text-[var(--vf-muted)]">
              {entry.hebrewOrGreek}
            </span>
          </div>

          <div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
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

          <p className="text-xs text-[var(--vf-muted)]">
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

        <div className="lg:col-span-4 flex flex-col gap-2">
          <Link
            href={`/reels?channel=${entry.channelId || "all-glory"}`}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs sm:text-sm font-semibold hover:opacity-95 active:scale-[0.99] transition-all"
          >
            <Play className="h-4 w-4" fill="currentColor" />
            <span>Play Jesus Reels</span>
          </Link>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePrayBack}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--vf-gold)]/50 bg-[var(--vf-gold-soft)]/70 px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <HeartHandshake className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Pray Back</span>
            </button>

            <button
              type="button"
              onClick={handleAddToComp}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Trophy className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>+Comp</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openVerseCardModal(passage.verses, passage.reference, {
                  defaultTemplateId: "bethlehem-night",
                  defaultFormatId: "story",
                  defaultGreeting: `Glory to ${entry.name}`,
                })
              }
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <ImageIcon className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <span>9:16 Status</span>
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
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-medium transition-colors ${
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
          </div>

          <Link
            href={`/read?book=${entry.bookId}&chapter=${entry.chapter}&verse=${entry.verse}`}
            className="inline-flex items-center justify-center gap-1.5 py-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Read Chapter in Context</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
