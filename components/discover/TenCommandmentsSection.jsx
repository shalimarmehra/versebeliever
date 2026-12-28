"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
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
  { id: "all", label: "All 10", desktopLabel: "All 10" },
  { id: "god", label: "I–IV · God", desktopLabel: "I–IV · Devotion to God" },
  { id: "neighbor", label: "V–X · Neighbor", desktopLabel: "V–X · Love for Neighbor" },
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
  const [selectedNumber, setSelectedNumber] = useState(1);
  const [prefaceExpanded, setPrefaceExpanded] = useState(false);
  const [expandedLongCmds, setExpandedLongCmds] = useState({});
  const [remoteChapter, setRemoteChapter] = useState(null);

  const chipRailRef = useRef(null);
  const cardRefs = useRef({});
  const touchStartRef = useRef(null);

  const isHome = variant === "home";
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

  const activeIndex = useMemo(() => {
    const idx = visibleItems.findIndex((c) => c.number === selectedNumber);
    return idx >= 0 ? idx : 0;
  }, [selectedNumber, visibleItems]);

  const activeCmd = visibleItems[activeIndex] || visibleItems[0] || null;

  const centerChip = (num) => {
    const rail = chipRailRef.current;
    if (!rail) return;
    const chip = rail.querySelector(`[data-cmd-chip="${num}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - rail.clientWidth / 2 + chip.offsetWidth / 2;
    rail.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  };

  const selectCommandment = (num, { scrollGrid = false } = {}) => {
    setSelectedNumber(num);
    centerChip(num);
    if (scrollGrid) {
      const cardEl = cardRefs.current[num];
      if (cardEl && cardEl.offsetParent !== null) {
        cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  };

  const stepActive = (delta) => {
    if (visibleItems.length <= 1) return;
    const nextIdx = (activeIndex + delta + visibleItems.length) % visibleItems.length;
    const nextItem = visibleItems[nextIdx];
    if (nextItem) selectCommandment(nextItem.number);
  };

  const handleTouchStart = (e) => {
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches?.[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      stepActive(dx < 0 ? 1 : -1);
    }
  };

  const handleToggleSave = (passage) => {
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${passage.reference}` : "Removed bookmark");
  };

  const renderCommandmentCard = (cmd, { isSpotlight = false } = {}) => {
    const { passage } = cmd;
    const firstVerse = passage.verses[0];
    const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
    const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];
    const highlighted = !isSpotlight && isHome && activeCmd?.number === cmd.number;
    const isLong = passage.text.length > 175;
    const isExpanded = !isSpotlight || !isLong || Boolean(expandedLongCmds[cmd.number]);

    return (
      <article
        key={`${isSpotlight ? "spot" : "grid"}-${cmd.number}`}
        ref={
          isSpotlight
            ? undefined
            : (el) => {
                if (el) cardRefs.current[cmd.number] = el;
              }
        }
        className={`rounded-2xl border bg-[var(--vf-bg)]/75 p-4 flex flex-col justify-between gap-3 transition-colors ${
          highlighted
            ? "border-[var(--vf-gold)] ring-1 ring-[var(--vf-gold)]/45"
            : "border-[var(--vf-border)] hover:border-[var(--vf-gold)]/55"
        } ${isSpotlight ? "" : "sm:p-5 gap-3.5"}`}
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
                <h3
                  className={`font-serif-display font-medium text-[var(--vf-text)] leading-snug ${
                    isSpotlight ? "text-xl" : "text-lg"
                  }`}
                >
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

            <span className="shrink-0 rounded-full bg-[var(--vf-surface)] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
              {cmd.tablet === "god" ? "To God" : "Neighbor"}
            </span>
          </div>

          <blockquote
            className={`font-scripture-newsreader text-[15px] sm:text-base leading-relaxed text-[var(--vf-text)] ${
              isExpanded ? "" : "line-clamp-4"
            }`}
          >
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
            className={isExpanded ? "" : "line-clamp-3"}
          />

          {isSpotlight && isLong && (
            <button
              type="button"
              onClick={() =>
                setExpandedLongCmds((prev) => ({
                  ...prev,
                  [cmd.number]: !prev[cmd.number],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
            >
              {isExpanded ? (
                <>
                  <span>Show concise view</span>
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>Read full {passage.verses.length} verses</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>

        <div className="pt-2.5 border-t border-[var(--vf-border)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--vf-forest)] truncate">
              {cmd.reference || passage.reference}
              <HindiReferenceTag
                bookId="exodus"
                chapter={20}
                verse={cmd.verse}
                endVerse={cmd.endVerse}
              />
            </span>
            <Link
              href={`/read?book=exodus&chapter=20&verse=${cmd.verse}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline shrink-0"
            >
              <BookOpen className="h-3 w-3" />
              <span>Read</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={saved}
              onClick={() => handleToggleSave(passage)}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs transition-all ${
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
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] sm:text-xs transition-all ${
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
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] sm:text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
            >
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </button>

            <button
              type="button"
              onClick={() => openVerseCardModal(passage.verses, passage.reference)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] sm:text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
            >
              <ImageIcon className="h-3 w-3" />
              <span>Card</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="ten-commandments"
      aria-labelledby="ten-commandments-heading"
      className={`vf-section-auto rounded-3xl vf-card scroll-mt-24 ${
        isHome ? "p-4 sm:p-6 space-y-3.5" : "p-5 sm:p-8 space-y-5"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <ScrollText className="h-3.5 w-3.5 shrink-0" />
            <span>Exodus 20:1–17 • {displayTx} &amp; हिन्दी</span>
          </span>
          <h2
            id="ten-commandments-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-0.5 leading-tight"
          >
            The Ten Commandments
          </h2>
          <p
            className={`text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-2xl leading-relaxed ${
              isHome ? "hidden sm:block" : ""
            }`}
          >
            The moral covenant spoken at Mount Sinai—ordering devotion to God and faithful love
            toward neighbor.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Link
            href="/read?book=exodus&chapter=20&verse=1"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 py-1 text-xs font-medium hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <span>Read Ex 20</span>
          </Link>
          {isHome ? (
            <Link
              href="/discover#ten-commandments"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Full Study</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              href="/read?book=deuteronomy&chapter=5&verse=6"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Deuteronomy 5 Parallel</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Covenant Preface (Compact expandable on mobile Home, expanded on sm+ / Discover) */}
      {prefacePassage && (
        <div className="rounded-2xl border-l-2 border-[var(--vf-gold)] bg-[var(--vf-surface)]/55 px-3.5 sm:px-5 py-2.5 sm:py-3.5">
          {isHome ? (
            <>
              <button
                type="button"
                aria-expanded={prefaceExpanded}
                onClick={() => setPrefaceExpanded((prev) => !prev)}
                className="sm:hidden w-full flex items-center justify-between gap-2 text-left"
              >
                <span className="text-xs text-[var(--vf-text-soft)] truncate">
                  <strong className="font-semibold text-[var(--vf-forest)] mr-1.5">
                    {prefacePassage.reference}:
                  </strong>
                  &ldquo;{prefacePassage.text}&rdquo;
                </span>
                {prefaceExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[var(--vf-muted)]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--vf-muted)]" />
                )}
              </button>

              {prefaceExpanded && (
                <div className="sm:hidden mt-2 pt-2 border-t border-[var(--vf-border)]/70 space-y-1.5">
                  <p className="font-scripture-newsreader text-sm leading-relaxed text-[var(--vf-text-soft)]">
                    &ldquo;{prefacePassage.text}&rdquo;
                  </p>
                  <HindiCompanionBlock
                    bookId="exodus"
                    chapter={20}
                    verse={1}
                    endVerse={2}
                    primaryTranslationId={activeTxId}
                    showReference={false}
                    compact
                  />
                </div>
              )}

              <div className="hidden sm:flex sm:items-center justify-between gap-3">
                <p className="font-scripture-newsreader text-sm sm:text-base leading-relaxed text-[var(--vf-text-soft)]">
                  &ldquo;{prefacePassage.text}&rdquo;
                </p>
                <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-forest)]">
                  {prefacePassage.reference}
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="font-scripture-newsreader text-sm sm:text-base leading-relaxed text-[var(--vf-text-soft)]">
                &ldquo;{prefacePassage.text}&rdquo;
              </p>
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[var(--vf-forest)]">
                {prefacePassage.reference}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Tablet Filter Tabs + Quick Roman Jump Rail */}
      <div className="space-y-2">
        <div
          className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5 overflow-x-auto vf-no-scrollbar"
          role="group"
          aria-label="Filter commandments"
        >
          {TABLET_FILTERS.map((tab) => {
            const active = tabletFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setTabletFilter(tab.id);
                  chipRailRef.current?.scrollTo({ left: 0, behavior: "smooth" });
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <span className="sm:hidden">{tab.label}</span>
                <span className="hidden sm:inline">{tab.desktopLabel}</span>
              </button>
            );
          })}
        </div>

        <div
          ref={chipRailRef}
          role="tablist"
          aria-label="Jump to commandment I through X"
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
        >
          {visibleItems.map((cmd) => {
            const isSelected = activeCmd?.number === cmd.number;
            return (
              <button
                key={cmd.number}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-cmd-chip={cmd.number}
                onClick={() => selectCommandment(cmd.number, { scrollGrid: true })}
                className={`shrink-0 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                  isSelected
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] shadow-xs"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]/60"
                }`}
              >
                <span className="font-serif-display font-semibold text-[var(--vf-gold)]">
                  {cmd.roman}
                </span>
                <span className={isSelected ? "font-semibold text-[var(--vf-text)]" : ""}>
                  {cmd.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Home Mobile Interactive Commandment Stage (<md) */}
      {isHome && activeCmd && (
        <div
          className="md:hidden space-y-2.5"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {renderCommandmentCard(activeCmd, { isSpotlight: true })}

          <div className="flex items-center justify-between gap-2 px-0.5">
            <button
              type="button"
              onClick={() => stepActive(-1)}
              aria-label="Previous commandment"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-1 min-w-0">
              <div className="flex items-center gap-1" aria-hidden="true">
                {visibleItems.map((cmd, idx) => {
                  const current = idx === activeIndex;
                  return (
                    <span
                      key={cmd.number}
                      className={`h-1.5 rounded-full transition-all ${
                        current
                          ? "w-5 bg-[var(--vf-gold)]"
                          : "w-1.5 bg-[var(--vf-border-strong)]"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] text-[var(--vf-muted)]">
                Commandment {activeCmd.roman} ({activeIndex + 1}/{visibleItems.length}) · Swipe or tap
              </span>
            </div>

            <button
              type="button"
              onClick={() => stepActive(1)}
              aria-label="Next commandment"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Responsive Grid (Desktop on Home, Full Grid on /discover) */}
      <div
        className={
          isHome
            ? "hidden md:grid md:grid-cols-2 gap-3.5"
            : "grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4"
        }
      >
        {visibleItems.map((cmd) => renderCommandmentCard(cmd, { isSpotlight: false }))}
      </div>
    </section>
  );
}
