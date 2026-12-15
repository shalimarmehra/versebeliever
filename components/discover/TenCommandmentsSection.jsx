"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Copy,
  Image as ImageIcon,
  NotebookPen,
  ScrollText,
} from "lucide-react";
import {
  TEN_COMMANDMENTS,
  TEN_COMMANDMENTS_PREFACE,
} from "@/data/discoverCollections";
import { getPassageFromDataset, loadChapter } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

const TABLET_FILTERS = [
  { id: "all", label: "All 10" },
  { id: "god", label: "I–IV · Devotion to God" },
  { id: "neighbor", label: "V–X · Love for Neighbor" },
];

function buildRangeFromChapter(chData, spec) {
  if (!chData?.verses?.length) return null;
  const start = spec.verse;
  const end = spec.endVerse || start;
  const matched = chData.verses.filter((v) => v.verse >= start && v.verse <= end);
  if (matched.length === 0) return null;

  return {
    book: chData.book,
    bookId: "exodus",
    chapter: 20,
    translationId: chData.translationId,
    translation: chData.translation,
    verse: start,
    endVerse: end,
    verses: matched,
    text: matched.map((v) => v.text).join(" "),
    reference: formatVerseReference({
      bookId: "exodus",
      bookName: chData.book?.name || "Exodus",
      chapter: 20,
      verse: start,
      endVerse: end !== start ? end : undefined,
    }),
  };
}

export default function TenCommandmentsSection({ variant = "discover" }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [tabletFilter, setTabletFilter] = useState("all");
  const [remoteChapter, setRemoteChapter] = useState(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    loadChapter("exodus", 20, {
      translation: activeTxId,
      sourceMode: preferences.dataSourceMode || "auto",
    }).then((res) => {
      if (!cancelled && res?.status === "ok") {
        setRemoteChapter({ txId: activeTxId, data: res });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode]);

  const { prefacePassage, resolvedCommandments, displayTx } = useMemo(() => {
    const useRemote = hydrated && remoteChapter?.txId === activeTxId ? remoteChapter.data : null;
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };

    const resolveSpec = (spec) => {
      if (useRemote) {
        const built = buildRangeFromChapter(useRemote, spec);
        if (built) return built;
      }
      return (
        getPassageFromDataset(spec, lookupTx, lookupOpts) ||
        getPassageFromDataset(spec, "ENGWEBP", lookupOpts)
      );
    };

    const preface = resolveSpec(TEN_COMMANDMENTS_PREFACE);
    const items = TEN_COMMANDMENTS.map((cmd) => ({
      ...cmd,
      passage: resolveSpec(cmd),
    })).filter((item) => item.passage);

    return {
      prefacePassage: preface,
      resolvedCommandments: items,
      displayTx: useRemote?.translation || preface?.translation || activeTxAbbr,
    };
  }, [activeTxAbbr, activeTxId, hydrated, remoteChapter]);

  const visibleItems = useMemo(() => {
    if (tabletFilter === "all") return resolvedCommandments;
    return resolvedCommandments.filter((c) => c.tablet === tabletFilter);
  }, [resolvedCommandments, tabletFilter]);

  const handleToggleSave = (passage) => {
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  const isHome = variant === "home";

  return (
    <section
      id="ten-commandments"
      aria-labelledby="ten-commandments-heading"
      className="vf-section-auto rounded-3xl vf-card p-5 sm:p-8 space-y-5 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <ScrollText className="h-3.5 w-3.5" />
            Foundational Scripture • Exodus 20:1–17 ({displayTx})
          </span>
          <h2
            id="ten-commandments-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-1"
          >
            The Ten Commandments
          </h2>
          <p className="text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-2xl leading-relaxed">
            The moral covenant spoken at Mount Sinai—ordering devotion to God and faithful love
            toward neighbor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/read?book=exodus&chapter=20&verse=1"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Read Exodus 20</span>
          </Link>
          {isHome ? (
            <Link
              href="/discover#ten-commandments"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Full Study</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              href="/read?book=deuteronomy&chapter=5&verse=6"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Deuteronomy 5 Parallel</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Covenant Preface (Exodus 20:1-2) */}
      {prefacePassage && (
        <div className="rounded-2xl border-l-2 border-[var(--vf-gold)] bg-[var(--vf-surface)]/55 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="font-scripture-newsreader text-sm sm:text-base leading-relaxed text-[var(--vf-text-soft)]">
            &ldquo;{prefacePassage.text}&rdquo;
          </p>
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-forest)]">
            {prefacePassage.reference}
          </span>
        </div>
      )}

      {/* Tablet Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter commandments">
        {TABLET_FILTERS.map((tab) => {
          const active = tabletFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTabletFilter(tab.id)}
              className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                  : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Numbered Commandments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
        {visibleItems.map((cmd) => {
          const { passage } = cmd;
          const firstVerse = passage.verses[0];
          const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
          const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];

          return (
            <article
              key={cmd.number}
              className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 p-4 sm:p-5 flex flex-col justify-between gap-3.5 hover:border-[var(--vf-gold)]/55 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--vf-forest-soft)] font-serif-display text-sm font-semibold text-[var(--vf-forest)]"
                    >
                      {cmd.roman}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-serif-display text-lg font-medium text-[var(--vf-text)] leading-snug">
                        {cmd.title}
                      </h3>
                      <span className="text-[11px] font-medium text-[var(--vf-muted)]">
                        {cmd.reference || passage.reference}
                        <HindiReferenceTag
                          bookId="exodus"
                          chapter={20}
                          verse={cmd.verse}
                          endVerse={cmd.endVerse}
                        />
                      </span>
                    </div>
                  </div>

                  {!isHome && (
                    <span className="shrink-0 rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
                      {cmd.tablet === "god" ? "First Tablet" : "Second Tablet"}
                    </span>
                  )}
                </div>

                <blockquote className="font-scripture-newsreader text-[15px] sm:text-base leading-relaxed text-[var(--vf-text)]">
                  &ldquo;{passage.text}&rdquo;
                </blockquote>
                <HindiCompanionBlock
                  bookId="exodus"
                  chapter={20}
                  verse={cmd.verse}
                  endVerse={cmd.endVerse}
                  primaryTranslationId={activeTxId}
                  showReference={false}
                  compact
                />
              </div>

              <div className="pt-2.5 border-t border-[var(--vf-border)] flex flex-wrap items-center justify-between gap-1.5">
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

                  {!isHome && (
                    <button
                      type="button"
                      onClick={() => openVerseCardModal(passage.verses, passage.reference)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
                    >
                      <ImageIcon className="h-3 w-3" />
                      <span>Card</span>
                    </button>
                  )}
                </div>

                <Link
                  href={`/read?book=exodus&chapter=20&verse=${cmd.verse}`}
                  className="inline-flex min-h-[34px] items-center gap-1 px-1.5 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                >
                  <span>Read</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
