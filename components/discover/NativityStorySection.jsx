"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarDays,
  Copy,
  Image as ImageIcon,
  NotebookPen,
  Sparkles,
} from "lucide-react";
import { NATIVITY_STORY } from "@/data/discoverCollections";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

export default function NativityStorySection({ variant = "discover" }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [remotePassages, setRemotePassages] = useState({});

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    Promise.all(
      NATIVITY_STORY.map(async (item) => {
        const key = `${activeTxId}:${item.id}`;
        const res = await loadPassage(item, {
          translation: activeTxId,
          sourceMode: preferences.dataSourceMode || "auto",
        });
        return { key, res };
      })
    ).then((results) => {
      if (cancelled) return;
      const updates = {};
      for (const { key, res } of results) {
        if (res?.status === "ok") updates[key] = res;
      }
      if (Object.keys(updates).length > 0) {
        setRemotePassages((prev) => ({ ...prev, ...updates }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode]);

  const items = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    return NATIVITY_STORY.map((item) => {
      const key = `${activeTxId}:${item.id}`;
      const passage =
        (hydrated ? remotePassages[key] : null) ||
        getPassageFromDataset(item, lookupTx, lookupOpts) ||
        getPassageFromDataset(item, "ENGWEBP", lookupOpts);
      return { ...item, passage };
    }).filter((x) => x.passage);
  }, [activeTxId, hydrated, remotePassages]);

  const displayTx = items[0]?.passage?.translation || activeTxAbbr;
  const isHome = variant === "home";

  const handleToggleSave = (passage) => {
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  return (
    <section
      id="nativity"
      aria-labelledby="nativity-story-heading"
      className="relative overflow-hidden rounded-3xl vf-card p-5 sm:p-8 space-y-5 scroll-mt-24 border border-[var(--vf-gold)]/45"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--vf-gold)]/65 to-transparent"
      />
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--vf-crimson)]">
            <Sparkles className="vf-star-twinkle h-3.5 w-3.5 text-[var(--vf-gold)]" />
            Advent &amp; Christmas Season • {displayTx}
          </span>
          <h2
            id="nativity-story-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-1"
          >
            The Story of Christmas
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-2xl leading-relaxed">
            Walk chronologically through Scripture from Isaiah’s promise of Immanuel to Bethlehem’s
            manger, the shepherds, and the Word made flesh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/plans?plan=advent-christmas-25"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>25-Day Advent Plan</span>
          </Link>
          <Link
            href="/read?book=luke&chapter=2&verse=1"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
            <span>Read Luke 2</span>
          </Link>
          {isHome && (
            <Link
              href="/discover#nativity"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Explore</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Milestones Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {items.map((item) => {
          const { passage } = item;
          const firstVerse = passage.verses[0];
          const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
          const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];

          return (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-[var(--vf-gold)]/55 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-gold-soft)] font-serif-display text-sm font-semibold text-[var(--vf-gold)]"
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)]">
                        {item.phase}
                      </span>
                      <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)] leading-snug">
                        {item.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <blockquote className="font-scripture-newsreader text-[15px] leading-relaxed text-[var(--vf-text)]">
                  &ldquo;{passage.text}&rdquo;
                </blockquote>
                <HindiCompanionBlock
                  bookId={item.bookId}
                  chapter={item.chapter}
                  verse={item.verse}
                  endVerse={item.endVerse}
                  primaryTranslationId={activeTxId}
                  showReference={false}
                  compact
                />
              </div>

              <div className="pt-2.5 border-t border-[var(--vf-border)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--vf-forest)]">
                    {passage.reference}
                    <HindiReferenceTag
                      bookId={item.bookId}
                      chapter={item.chapter}
                      verse={item.verse}
                      endVerse={item.endVerse}
                    />
                  </span>
                  <Link
                    href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                  >
                    <span>Read</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={saved}
                    onClick={() => handleToggleSave(passage)}
                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all ${
                      saved
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                        : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                    }`}
                  >
                    <Bookmark
                      className="h-3 w-3 text-[var(--vf-gold)]"
                      fill={saved ? "currentColor" : "none"}
                    />
                    <span>{saved ? "Saved" : "Save"}</span>
                  </button>

                  {!isHome && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!firstVerse) return;
                        openNoteModal(
                          { ...firstVerse, text: passage.text, reference: passage.reference },
                          verseNotes[0] || null
                        );
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all ${
                        verseNotes.length > 0
                          ? "border-[var(--vf-sage)]/60 bg-[var(--vf-sage-soft)] text-[var(--vf-text)] font-medium"
                          : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      <NotebookPen className="h-3 w-3 text-[var(--vf-sage)]" />
                      <span>{verseNotes.length > 0 ? `Note (${verseNotes.length})` : "Note"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyToClipboard(
                        `"${passage.text}" — ${passage.reference} (${displayTx})`
                      );
                      if (ok) showToast(`Copied ${passage.reference}`);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      openVerseCardModal(passage.verses, passage.reference, {
                        defaultTemplateId: "candlelight-gold",
                      })
                    }
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                  >
                    <ImageIcon className="h-3 w-3 text-[var(--vf-gold)]" />
                    <span>Christmas Card</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
