"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  NotebookPen,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { NAMES_OF_GOD } from "@/data/discoverCollections";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import { copyToClipboard } from "@/lib/utils/share";

const GROUP_FILTERS = [
  { id: "all", label: "All 9", desktopLabel: "All 9 Names" },
  { id: "covenant", label: "Yahweh (5)", desktopLabel: "Yahweh Covenant (5)" },
  { id: "foundational", label: "LORD (4)", desktopLabel: "El & Adonai (4)" },
];

export default function NamesOfGodSection({ variant = "discover" }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [groupFilter, setGroupFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(NAMES_OF_GOD[0]?.id || "elohim");
  const [recallMode, setRecallMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState({});
  const [remotePassages, setRemotePassages] = useState({});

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
    Promise.all(
      NAMES_OF_GOD.map(async (item) => {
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

  const resolvedNames = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const lookupOpts = {
      skipCustom: !hydrated,
      skipClientCache: !hydrated,
    };
    return NAMES_OF_GOD.map((item) => {
      const key = `${activeTxId}:${item.id}`;
      const passage =
        (hydrated ? remotePassages[key] : null) ||
        getPassageFromDataset(item, lookupTx, lookupOpts) ||
        getPassageFromDataset(item, "ENGWEBP", lookupOpts);
      return { ...item, passage };
    }).filter((x) => x.passage);
  }, [activeTxId, hydrated, remotePassages]);

  const visibleItems = useMemo(() => {
    if (groupFilter === "all") return resolvedNames;
    return resolvedNames.filter((item) => item.group === groupFilter);
  }, [groupFilter, resolvedNames]);

  const activeIndex = useMemo(() => {
    const idx = visibleItems.findIndex((item) => item.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [selectedId, visibleItems]);

  const activeItem = visibleItems[activeIndex] || visibleItems[0] || null;
  const displayTx = resolvedNames[0]?.passage?.translation || activeTxAbbr;

  const centerChip = (id) => {
    const rail = chipRailRef.current;
    if (!rail) return;
    const chip = rail.querySelector(`[data-chip-id="${id}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - rail.clientWidth / 2 + chip.offsetWidth / 2;
    rail.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  };

  const selectName = (id, { scrollGrid = false } = {}) => {
    setSelectedId(id);
    centerChip(id);
    if (scrollGrid) {
      const cardEl = cardRefs.current[id];
      if (cardEl && cardEl.offsetParent !== null) {
        cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  };

  const stepActive = (delta) => {
    if (visibleItems.length <= 1) return;
    const nextIdx = (activeIndex + delta + visibleItems.length) % visibleItems.length;
    const nextItem = visibleItems[nextIdx];
    if (nextItem) selectName(nextItem.id);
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

  const toggleReveal = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleRecall = () => {
    setRecallMode((prev) => {
      const next = !prev;
      setRevealedIds({});
      return next;
    });
  };

  const handleToggleSave = (item) => {
    const { passage } = item;
    const first = passage?.verses?.[0];
    if (!first) return;
    const saved = toggleBookmark(
      { ...first, text: passage.text, reference: passage.reference },
      { collectionId: "favorites" }
    );
    showToast(saved ? `Saved ${item.name} (${passage.reference})` : "Removed bookmark");
  };

  const revealedVisibleCount = visibleItems.filter((item) => revealedIds[item.id]).length;

  const renderNameCard = (item, { isSpotlight = false } = {}) => {
    const { passage } = item;
    const firstVerse = passage.verses[0];
    const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
    const verseNotes = firstVerse ? getNotesForVerse(firstVerse) : [];
    const hidden = recallMode && !revealedIds[item.id];
    const highlighted = !isSpotlight && isHome && activeItem?.id === item.id;

    return (
      <article
        key={`${isSpotlight ? "spot" : "grid"}-${item.id}`}
        ref={
          isSpotlight
            ? undefined
            : (el) => {
                if (el) cardRefs.current[item.id] = el;
              }
        }
        id={isSpotlight ? undefined : `name-card-${item.id}`}
        className={`rounded-2xl border bg-[var(--vf-bg)]/75 p-4 flex flex-col justify-between gap-3 transition-colors scroll-mt-24 ${
          highlighted
            ? "border-[var(--vf-gold)] ring-1 ring-[var(--vf-gold)]/45"
            : "border-[var(--vf-border)] hover:border-[var(--vf-gold)]/60"
        } ${isSpotlight ? "" : "sm:p-5"}`}
      >
        <div className="space-y-2.5">
          {/* Card Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className={`font-serif-display font-semibold text-[var(--vf-text)] leading-tight ${
                    isSpotlight ? "text-2xl" : "text-xl"
                  }`}
                >
                  {item.name}
                </h3>
                <span
                  lang="he"
                  dir="rtl"
                  className="rounded-lg bg-[var(--vf-surface)] px-2 py-0.5 text-xs font-medium text-[var(--vf-forest)]"
                >
                  {item.hebrew}
                </span>
              </div>

              {hidden ? (
                <button
                  type="button"
                  onClick={() => toggleReveal(item.id)}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--vf-surface)] border border-dashed border-[var(--vf-gold)]/60 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
                >
                  <Eye className="h-3 w-3 text-[var(--vf-gold)]" />
                  <span>Meaning hidden — tap to reveal</span>
                </button>
              ) : (
                <span className="mt-1.5 inline-block rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
                  {item.meaning}
                </span>
              )}
            </div>

            <span className="shrink-0 rounded-full bg-[var(--vf-surface)]/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--vf-muted)]">
              {item.group === "covenant" ? "Covenant" : "LORD"}
            </span>
          </div>

          {hidden ? (
            <button
              type="button"
              onClick={() => toggleReveal(item.id)}
              className="w-full min-h-[104px] rounded-xl border border-dashed border-[var(--vf-gold)]/60 bg-[var(--vf-surface)]/45 p-4 flex flex-col items-center justify-center gap-1.5 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]/45 active:scale-[0.99] transition-all"
            >
              <Eye className="h-4 w-4 text-[var(--vf-gold)]" />
              <span>Tap to reveal meaning &amp; Scripture</span>
              <span className="text-[11px] text-[var(--vf-muted)] font-normal">
                {passage.reference}
              </span>
            </button>
          ) : (
            <>
              <p className="text-xs font-medium text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2 leading-relaxed">
                {item.memoryCue}
              </p>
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
            </>
          )}
        </div>

        {/* Footer Reference + Compact Actions */}
        <div className="pt-2.5 border-t border-[var(--vf-border)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--vf-forest)] truncate">
              {passage.reference}
              <HindiReferenceTag
                bookId={item.bookId}
                chapter={item.chapter}
                verse={item.verse}
                endVerse={item.endVerse}
              />
            </span>
            <div className="flex items-center gap-2.5 shrink-0">
              {recallMode && !hidden && (
                <button
                  type="button"
                  onClick={() => toggleReveal(item.id)}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-sage)] hover:underline"
                >
                  <Check className="h-3 w-3" />
                  <span>Hide</span>
                </button>
              )}
              <Link
                href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
              >
                <BookOpen className="h-3 w-3" />
                <span>Read</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={saved}
              onClick={() => handleToggleSave(item)}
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
                  {
                    ...firstVerse,
                    text: `${item.name} (${item.meaning}): ${passage.text}`,
                    reference: passage.reference,
                  },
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
                  `${item.name} (${item.meaning}) — "${passage.text}" (${passage.reference} · ${displayTx})`
                );
                if (ok) showToast(`Copied ${item.name}`);
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border)] px-2.5 py-1 text-[11px] sm:text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-all"
            >
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openVerseCardModal(passage.verses, `${item.name} · ${passage.reference}`)
              }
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
      id="names-of-god"
      aria-labelledby="names-of-god-heading"
      className={`vf-section-auto rounded-3xl vf-card scroll-mt-24 border border-[var(--vf-gold)]/40 ${
        isHome ? "p-4 sm:p-6 space-y-3.5" : "p-5 sm:p-8 space-y-5"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Fast-Recognition • {displayTx} &amp; हिन्दी</span>
          </span>
          <h2
            id="names-of-god-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] mt-0.5 leading-tight"
          >
            Names of the LORD
          </h2>
          <p
            className={`text-xs sm:text-sm text-[var(--vf-muted)] mt-1 max-w-2xl leading-relaxed ${
              isHome ? "hidden sm:block" : ""
            }`}
          >
            Keep God’s character clear in mind—from foundational names of strength to the five
            Yahweh covenant promises. Toggle <strong>Quick Recall</strong> to test and memorize fast.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            aria-pressed={recallMode}
            onClick={handleToggleRecall}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-all ${
              recallMode
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                : "border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            {recallMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{recallMode ? "Exit Recall" : "Quick Recall"}</span>
          </button>

          {isHome && (
            <Link
              href="/discover#names-of-god"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3.5 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Full Study</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Filter Row + Recall Counter */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div
          className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5 overflow-x-auto vf-no-scrollbar"
          role="group"
          aria-label="Filter names of God"
        >
          {GROUP_FILTERS.map((tab) => {
            const active = groupFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setGroupFilter(tab.id);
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

        {recallMode && (
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-[var(--vf-forest)]">
              {revealedVisibleCount}/{visibleItems.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setRevealedIds(
                  Object.fromEntries(NAMES_OF_GOD.map((item) => [item.id, true]))
                )
              }
              className="font-medium text-[var(--vf-forest)] hover:underline px-1.5 py-0.5"
            >
              Reveal All
            </button>
            <button
              type="button"
              onClick={() => setRevealedIds({})}
              aria-label="Hide all revealed meanings"
              className="inline-flex items-center gap-1 text-[var(--vf-muted)] hover:text-[var(--vf-text)] px-1.5 py-0.5"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* Interactive Fast Memory Selector Strip */}
      <div className="space-y-1.5">
        <div
          ref={chipRailRef}
          role="tablist"
          aria-label="Quick select a Name of the LORD"
          className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
        >
          {visibleItems.map((item) => {
            const isSelected = activeItem?.id === item.id;
            const hiddenCue = recallMode && !revealedIds[item.id];
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-chip-id={item.id}
                onClick={() => selectName(item.id, { scrollGrid: true })}
                className={`shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                  isSelected
                    ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] shadow-xs"
                    : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:border-[var(--vf-gold)]/60"
                }`}
              >
                <span className={isSelected ? "font-semibold text-[var(--vf-text)]" : ""}>
                  {item.name}
                </span>
                <span className="text-[var(--vf-gold)]">
                  · {hiddenCue ? "?" : item.shortCue}
                </span>
              </button>
            );
          })}
        </div>

        {!isHome && (
          <p className="text-xs text-[var(--vf-muted)] leading-relaxed px-0.5">
            <strong className="font-medium text-[var(--vf-text)]">Foundational LORD:</strong>{" "}
            Elohim (Creator) · El Shaddai (God Almighty) · Adonai (Sovereign Lord) · El Elyon (God Most High)
          </p>
        )}
      </div>

      {/* Home Mobile Interactive Deck (<md) */}
      {isHome && activeItem && (
        <div
          className="md:hidden space-y-2.5"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {renderNameCard(activeItem, { isSpotlight: true })}

          <div className="flex items-center justify-between gap-2 px-0.5">
            <button
              type="button"
              onClick={() => stepActive(-1)}
              aria-label="Previous name of God"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-1 min-w-0">
              <div className="flex items-center gap-1" aria-hidden="true">
                {visibleItems.map((item, idx) => {
                  const current = idx === activeIndex;
                  return (
                    <span
                      key={item.id}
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
                {activeIndex + 1} of {visibleItems.length} · Swipe or tap name
              </span>
            </div>

            <button
              type="button"
              onClick={() => stepActive(1)}
              aria-label="Next name of God"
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
            ? "hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-3.5"
            : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4"
        }
      >
        {visibleItems.map((item) => renderNameCard(item, { isSpotlight: false }))}
      </div>
    </section>
  );
}
