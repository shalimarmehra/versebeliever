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
  Cross,
  Crown,
  Image as ImageIcon,
  NotebookPen,
  Sparkles,
} from "lucide-react";
import {
  JESUS_EXALTED_PASSAGES,
  RESURRECTION_APPEARANCES,
  SEVEN_WORDS_FROM_CROSS,
} from "@/data/jesusGloryData";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useNotes } from "@/hooks/useNotes";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";
import LiveScriptureSnippet from "@/components/study/LiveScriptureSnippet";
import { copyToClipboard } from "@/lib/utils/share";

export default function ExaltJesusSection({ variant = "discover" }) {
  const { preferences } = useReadingPreferences();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { getNotesForVerse } = useNotes();
  const hydrated = useIsHydrated();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [sectionTab, setSectionTab] = useState("name"); // "name" | "cross"
  const [mobileCrossFocus, setMobileCrossFocus] = useState("cross"); // "cross" | "risen"
  const [selectedHymnId, setSelectedHymnId] = useState(
    JESUS_EXALTED_PASSAGES[0]?.id || "name-above-all"
  );
  const [selectedCrossId, setSelectedCrossId] = useState(
    SEVEN_WORDS_FROM_CROSS[0]?.id || "cross-word-1"
  );
  const [selectedRisenId, setSelectedRisenId] = useState(
    RESURRECTION_APPEARANCES[0]?.id || "risen-mary"
  );
  const [remotePassages, setRemotePassages] = useState({});
  const [expandedCross, setExpandedCross] = useState({});

  const nameRailRef = useRef(null);
  const crossRailRef = useRef(null);
  const risenRailRef = useRef(null);
  const touchStartRef = useRef(null);

  const isHome = variant === "home";
  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  useEffect(() => {
    if (!hydrated || activeTxId === "ENGWEBP") return undefined;
    let cancelled = false;
    Promise.all(
      JESUS_EXALTED_PASSAGES.map((item) =>
        loadPassage(item, {
          translation: activeTxId,
          sourceMode: preferences.dataSourceMode || "auto",
        }).then((res) => ({ key: `${activeTxId}:${item.id}`, res }))
      )
    ).then((results) => {
      if (cancelled) return;
      const patch = {};
      for (const { key, res } of results) {
        if (res?.status === "ok") patch[key] = res;
      }
      if (Object.keys(patch).length > 0) {
        setRemotePassages((prev) => ({ ...prev, ...patch }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTxId, hydrated, preferences.dataSourceMode]);

  const allResolvedHymns = useMemo(() => {
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const opts = { skipCustom: !hydrated, skipClientCache: !hydrated };
    return JESUS_EXALTED_PASSAGES.map((item) => {
      const key = `${activeTxId}:${item.id}`;
      const passage =
        (hydrated ? remotePassages[key] : null) ||
        getPassageFromDataset(item, lookupTx, opts) ||
        getPassageFromDataset(item, "ENGWEBP", opts);
      return passage ? { ...item, passage } : null;
    }).filter(Boolean);
  }, [activeTxId, hydrated, remotePassages]);

  const desktopHymns = useMemo(
    () => (isHome ? allResolvedHymns.slice(0, 4) : allResolvedHymns),
    [allResolvedHymns, isHome]
  );

  const activeHymnIdx = useMemo(() => {
    const idx = allResolvedHymns.findIndex((item) => item.id === selectedHymnId);
    return idx >= 0 ? idx : 0;
  }, [allResolvedHymns, selectedHymnId]);
  const activeHymn = allResolvedHymns[activeHymnIdx] || allResolvedHymns[0] || null;

  const activeCrossIdx = useMemo(() => {
    const idx = SEVEN_WORDS_FROM_CROSS.findIndex((item) => item.id === selectedCrossId);
    return idx >= 0 ? idx : 0;
  }, [selectedCrossId]);
  const activeCrossWord = SEVEN_WORDS_FROM_CROSS[activeCrossIdx] || SEVEN_WORDS_FROM_CROSS[0];

  const activeRisenIdx = useMemo(() => {
    const idx = RESURRECTION_APPEARANCES.findIndex((item) => item.id === selectedRisenId);
    return idx >= 0 ? idx : 0;
  }, [selectedRisenId]);
  const activeRisenItem = RESURRECTION_APPEARANCES[activeRisenIdx] || RESURRECTION_APPEARANCES[0];

  const centerChipInRail = (railRef, id) => {
    const rail = railRef.current;
    if (!rail) return;
    const chip = rail.querySelector(`[data-chip-id="${id}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - rail.clientWidth / 2 + chip.offsetWidth / 2;
    rail.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  };

  const selectHymn = (id) => {
    setSelectedHymnId(id);
    centerChipInRail(nameRailRef, id);
  };

  const selectCross = (id) => {
    setSelectedCrossId(id);
    centerChipInRail(crossRailRef, id);
  };

  const selectRisen = (id) => {
    setSelectedRisenId(id);
    centerChipInRail(risenRailRef, id);
  };

  const stepCollection = (items, curIdx, selectFn, delta) => {
    if (!items.length) return;
    const nextIdx = (curIdx + delta + items.length) % items.length;
    if (items[nextIdx]?.id) selectFn(items[nextIdx].id);
  };

  const handleTouchStart = (e) => {
    const t = e.touches?.[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e, onStep) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = e.changedTouches?.[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      onStep(dx < 0 ? 1 : -1);
    }
  };

  const renderHymnCard = (item, { isSpotlight = false } = {}) => {
    const { passage } = item;
    const firstVerse = passage.verses?.[0];
    const saved = firstVerse ? isBookmarked(firstVerse.key) : false;
    const verseNotes = firstVerse ? getNotesForVerse(firstVerse.key) : [];

    return (
      <article
        key={`${isSpotlight ? "spot" : "grid"}-${item.id}`}
        className={`rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/75 p-4 flex flex-col justify-between gap-3 hover:border-[var(--vf-gold)]/60 transition-colors ${
          isSpotlight ? "" : "sm:p-5 gap-3.5"
        }`}
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--vf-text)]">
              <Sparkles className="h-3 w-3 text-[var(--vf-gold)]" />
              {item.jesusTitle}
            </span>
            <span className="text-xs font-semibold text-[var(--vf-forest)]">
              {passage.reference}
              <HindiReferenceTag
                bookId={item.bookId}
                chapter={item.chapter}
                verse={item.verse}
                endVerse={item.endVerse}
              />
            </span>
          </div>

          <h3
            className={`font-serif-display font-medium text-[var(--vf-text)] leading-snug ${
              isSpotlight ? "text-xl" : "text-lg sm:text-xl"
            }`}
          >
            {item.title}
          </h3>

          <blockquote className="font-scripture-newsreader text-[15px] sm:text-base leading-relaxed text-[var(--vf-text)]">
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

          <p className="text-xs text-[var(--vf-muted)] leading-relaxed">{item.meaning}</p>
        </div>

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
            <Link
              href={`/read?book=${item.bookId}&chapter=${item.chapter}&verse=${item.verse}`}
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
              onClick={() => {
                if (!firstVerse) return;
                const nowSaved = toggleBookmark(
                  { ...firstVerse, text: passage.text, reference: passage.reference },
                  { collectionId: "favorites" }
                );
                showToast(nowSaved ? `Saved ${passage.reference}` : "Removed bookmark");
              }}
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
                    text: `${item.title}: ${passage.text}`,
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
                  `"${passage.text}" — ${passage.reference} (${passage.translation})`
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

  const renderCrossWordCard = (entry, { isSpotlight = false } = {}) => {
    const key = `cross:${entry.id}`;
    const open = Boolean(expandedCross[key]);
    const refLabel = formatVerseReference(entry.passageSpec);
    return (
      <div
        key={`${isSpotlight ? "spot" : "grid"}-${entry.id}`}
        className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/75 p-4 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--vf-crimson-soft)] text-xs font-bold text-[var(--vf-crimson)]">
              {entry.order}
            </span>
            <div className="min-w-0">
              <h4 className="font-serif-display text-lg font-medium text-[var(--vf-text)] leading-snug">
                &ldquo;{entry.word}&rdquo;
              </h4>
              <p className="text-[11px] font-medium text-[var(--vf-gold)]">
                {entry.theme} · {refLabel}
                <HindiReferenceTag
                  bookId={entry.passageSpec.bookId}
                  chapter={entry.passageSpec.chapter}
                  verse={entry.passageSpec.verse}
                  endVerse={entry.passageSpec.endVerse}
                />
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[var(--vf-text-soft)] leading-relaxed">
          {entry.summary}
        </p>

        {open && <LiveScriptureSnippet spec={entry.passageSpec} compact />}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setExpandedCross((p) => ({ ...p, [key]: !p[key] }))}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/50 px-3 py-1 text-[11px] font-medium text-[var(--vf-text)]"
          >
            {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            <span>{open ? "Hide Verse" : "Show English + हिन्दी Verse"}</span>
          </button>

          <Link
            href={`/read?book=${entry.passageSpec.bookId}&chapter=${entry.passageSpec.chapter}&verse=${entry.passageSpec.verse}`}
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Read Chapter →
          </Link>
        </div>
      </div>
    );
  };

  const renderRisenCard = (entry, { isSpotlight = false } = {}) => {
    const key = `risen:${entry.id}`;
    const open = Boolean(expandedCross[key]);
    const refLabel = formatVerseReference(entry.passageSpec);
    return (
      <div
        key={`${isSpotlight ? "spot" : "grid"}-${entry.id}`}
        className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)]/45 p-4 space-y-2.5 flex flex-col justify-between"
      >
        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-[var(--vf-forest)]">
            #{entry.order} · {refLabel}
            <HindiReferenceTag
              bookId={entry.passageSpec.bookId}
              chapter={entry.passageSpec.chapter}
              verse={entry.passageSpec.verse}
              endVerse={entry.passageSpec.endVerse}
            />
          </span>
          <h4 className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
            {entry.title}
          </h4>
          <p className="text-xs text-[var(--vf-text-soft)] leading-relaxed">{entry.summary}</p>
          {open && <LiveScriptureSnippet spec={entry.passageSpec} compact />}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--vf-border)]/70">
          <button
            type="button"
            onClick={() => setExpandedCross((p) => ({ ...p, [key]: !p[key] }))}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[var(--vf-gold)]/45 bg-[var(--vf-gold-soft)]/45 px-2.5 py-0.5 text-[11px] font-medium text-[var(--vf-text)]"
          >
            {open ? "Hide Verse" : "Show English + हिन्दी"}
          </button>
          <Link
            href={`/read?book=${entry.passageSpec.bookId}&chapter=${entry.passageSpec.chapter}&verse=${entry.passageSpec.verse}`}
            className="text-xs font-medium text-[var(--vf-forest)] hover:underline"
          >
            Open Chapter →
          </Link>
        </div>
      </div>
    );
  };

  return (
    <section
      id="glorify-jesus"
      aria-labelledby="glorify-jesus-heading"
      className={`relative overflow-hidden rounded-3xl vf-card border border-[var(--vf-gold)]/45 space-y-4 scroll-mt-24 shadow-[var(--vf-shadow-soft)] ${
        isHome ? "p-4 sm:p-6" : "p-5 sm:p-8 space-y-5"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[var(--vf-gold)]">
            <Crown className="h-3.5 w-3.5 shrink-0" />
            <span>All Glory to Jesus • {activeTxAbbr} &amp; हिन्दी</span>
          </span>
          <h2
            id="glorify-jesus-heading"
            className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)] leading-tight"
          >
            The Name Above Every Name
          </h2>
          <p
            className={`text-xs sm:text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed ${
              isHome ? "hidden sm:block" : ""
            }`}
          >
            Exalt Jesus Christ through Scripture—meditate on His supreme name, His seven final words on Calvary, and His victorious resurrection.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5 shrink-0">
          <div className="shrink-0 inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setSectionTab("name")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                sectionTab === "name"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              Exalted Name
            </button>
            <button
              type="button"
              onClick={() => setSectionTab("cross")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                sectionTab === "cross"
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                  : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              Cross &amp; Risen
            </button>
          </div>

          <Link
            href="/moments?filter=red-letter"
            className="shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-crimson)]/35 bg-[var(--vf-crimson-soft)] px-3 py-1 text-xs font-medium text-[var(--vf-crimson)] hover:border-[var(--vf-crimson)] transition-colors"
          >
            <Sparkles className="h-3 w-3" />
            <span>Jesus Spoke</span>
          </Link>

          {isHome && (
            <Link
              href="/discover#glorify-jesus"
              className="shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)] px-3 py-1 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <span>Full Study</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      {/* Tab 1: Exalted Jesus Christ Hymns & Verses */}
      {sectionTab === "name" ? (
        <>
          {/* Home Mobile Interactive Spotlight Deck (<md) */}
          {isHome && activeHymn && (
            <div
              className="md:hidden space-y-2.5"
              onTouchStart={handleTouchStart}
              onTouchEnd={(e) =>
                handleTouchEnd(e, (delta) =>
                  stepCollection(allResolvedHymns, activeHymnIdx, selectHymn, delta)
                )
              }
            >
              <div
                ref={nameRailRef}
                role="tablist"
                aria-label="Quick select Exalted Name passage"
                className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
              >
                {allResolvedHymns.map((item) => {
                  const selected = item.id === activeHymn.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      data-chip-id={item.id}
                      onClick={() => selectHymn(item.id)}
                      className={`shrink-0 inline-flex min-h-[34px] items-center rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                        selected
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-semibold shadow-xs"
                          : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      {item.jesusTitle}
                    </button>
                  );
                })}
              </div>

              {renderHymnCard(activeHymn, { isSpotlight: true })}

              <div className="flex items-center justify-between gap-2 px-0.5">
                <button
                  type="button"
                  onClick={() =>
                    stepCollection(allResolvedHymns, activeHymnIdx, selectHymn, -1)
                  }
                  aria-label="Previous Exalted Jesus passage"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex flex-col items-center gap-1 min-w-0">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {allResolvedHymns.map((item, idx) => (
                      <span
                        key={item.id}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeHymnIdx
                            ? "w-5 bg-[var(--vf-gold)]"
                            : "w-1.5 bg-[var(--vf-border-strong)]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[var(--vf-muted)]">
                    {activeHymnIdx + 1} of {allResolvedHymns.length} · Swipe or tap title
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    stepCollection(allResolvedHymns, activeHymnIdx, selectHymn, 1)
                  }
                  aria-label="Next Exalted Jesus passage"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Desktop Grid on Home & Full Grid on /discover */}
          <div
            className={
              isHome
                ? "hidden md:grid md:grid-cols-2 gap-3.5"
                : "grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4"
            }
          >
            {desktopHymns.map((item) => renderHymnCard(item, { isSpotlight: false }))}
          </div>
        </>
      ) : (
        /* Tab 2: 7 Sayings from the Cross + Resurrection Appearances */
        <>
          {/* Home Mobile Interactive Stage (<md) */}
          {isHome && (
            <div className="md:hidden space-y-3">
              {/* Sub-switcher: 7 Words vs Risen */}
              <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => setMobileCrossFocus("cross")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    mobileCrossFocus === "cross"
                      ? "bg-[var(--vf-crimson-soft)] text-[var(--vf-crimson)] border border-[var(--vf-crimson)]/35"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Cross className="h-3 w-3" />
                  <span>7 Last Words ({SEVEN_WORDS_FROM_CROSS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileCrossFocus("risen")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    mobileCrossFocus === "risen"
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>He Is Risen ({RESURRECTION_APPEARANCES.length})</span>
                </button>
              </div>

              {mobileCrossFocus === "cross" && activeCrossWord ? (
                <div
                  className="space-y-2.5"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={(e) =>
                    handleTouchEnd(e, (delta) =>
                      stepCollection(SEVEN_WORDS_FROM_CROSS, activeCrossIdx, selectCross, delta)
                    )
                  }
                >
                  <div
                    ref={crossRailRef}
                    role="tablist"
                    aria-label="Jump to word 1 through 7 from the Cross"
                    className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
                  >
                    {SEVEN_WORDS_FROM_CROSS.map((entry) => {
                      const selected = entry.id === activeCrossWord.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          data-chip-id={entry.id}
                          onClick={() => selectCross(entry.id)}
                          className={`shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                            selected
                              ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-semibold shadow-xs"
                              : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                          }`}
                        >
                          <span className="font-bold text-[var(--vf-crimson)]">
                            {entry.order}.
                          </span>
                          <span className="truncate max-w-[140px]">{entry.word}</span>
                        </button>
                      );
                    })}
                  </div>

                  {renderCrossWordCard(activeCrossWord, { isSpotlight: true })}

                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        stepCollection(SEVEN_WORDS_FROM_CROSS, activeCrossIdx, selectCross, -1)
                      }
                      aria-label="Previous word from the Cross"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    <div className="flex flex-col items-center gap-1 min-w-0">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {SEVEN_WORDS_FROM_CROSS.map((entry, idx) => (
                          <span
                            key={entry.id}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === activeCrossIdx
                                ? "w-5 bg-[var(--vf-crimson)]"
                                : "w-1.5 bg-[var(--vf-border-strong)]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[var(--vf-muted)]">
                        Word {activeCrossWord.order} of {SEVEN_WORDS_FROM_CROSS.length} · Swipe or tap
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        stepCollection(SEVEN_WORDS_FROM_CROSS, activeCrossIdx, selectCross, 1)
                      }
                      aria-label="Next word from the Cross"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : activeRisenItem ? (
                <div
                  className="space-y-2.5"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={(e) =>
                    handleTouchEnd(e, (delta) =>
                      stepCollection(RESURRECTION_APPEARANCES, activeRisenIdx, selectRisen, delta)
                    )
                  }
                >
                  <div
                    ref={risenRailRef}
                    role="tablist"
                    aria-label="Jump to Resurrection appearance"
                    className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
                  >
                    {RESURRECTION_APPEARANCES.map((entry) => {
                      const selected = entry.id === activeRisenItem.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          data-chip-id={entry.id}
                          onClick={() => selectRisen(entry.id)}
                          className={`shrink-0 inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                            selected
                              ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-semibold shadow-xs"
                              : "border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                          }`}
                        >
                          <span className="font-semibold text-[var(--vf-forest)]">
                            #{entry.order}
                          </span>
                          <span className="truncate max-w-[140px]">{entry.title}</span>
                        </button>
                      );
                    })}
                  </div>

                  {renderRisenCard(activeRisenItem, { isSpotlight: true })}

                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        stepCollection(
                          RESURRECTION_APPEARANCES,
                          activeRisenIdx,
                          selectRisen,
                          -1
                        )
                      }
                      aria-label="Previous resurrection appearance"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    <div className="flex flex-col items-center gap-1 min-w-0">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {RESURRECTION_APPEARANCES.map((entry, idx) => (
                          <span
                            key={entry.id}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === activeRisenIdx
                                ? "w-5 bg-[var(--vf-gold)]"
                                : "w-1.5 bg-[var(--vf-border-strong)]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[var(--vf-muted)]">
                        Appearance {activeRisenItem.order} of {RESURRECTION_APPEARANCES.length} · Swipe or tap
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        stepCollection(RESURRECTION_APPEARANCES, activeRisenIdx, selectRisen, 1)
                      }
                      aria-label="Next resurrection appearance"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Desktop Grid on Home & Full Stacked Grids on /discover */}
          <div className={isHome ? "hidden md:block space-y-6" : "space-y-6"}>
            <div className="space-y-3">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--vf-crimson)]">
                <Cross className="h-3.5 w-3.5" />
                Seven Last Words of Jesus From the Cross (1 → 7)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(isHome ? SEVEN_WORDS_FROM_CROSS.slice(0, 4) : SEVEN_WORDS_FROM_CROSS).map(
                  (entry) => renderCrossWordCard(entry, { isSpotlight: false })
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--vf-forest)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                He Is Risen — Resurrection Appearances &amp; Commission
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {(isHome
                  ? RESURRECTION_APPEARANCES.slice(0, 3)
                  : RESURRECTION_APPEARANCES
                ).map((entry) => renderRisenCard(entry, { isSpotlight: false }))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
