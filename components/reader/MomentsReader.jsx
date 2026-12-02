"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Highlighter,
  Image as ImageIcon,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  NotebookPen,
  Share2,
  Shuffle,
  Sparkles,
  Sun,
  Type,
} from "lucide-react";
import {
  MOMENTS_FILTERS,
  generateShuffledMomentsBatch,
} from "@/lib/bible/momentsFeed";
import { loadPassage } from "@/lib/bible/bibleProvider";
import {
  VERIFIED_TRANSLATIONS,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useBookmarks } from "@/hooks/useBookmarks";
import { HIGHLIGHT_COLORS, useHighlights } from "@/hooks/useHighlights";
import { useNotes } from "@/hooks/useNotes";
import { useTheme } from "@/hooks/useTheme";
import { useAppShell } from "@/components/shared/AppContext";
import { copyToClipboard, shareContent } from "@/lib/utils/share";

const VerseDetailsModal = dynamic(
  () => import("@/components/verses/VerseDetailsModal"),
  { ssr: false }
);

const AMBIENT_GLOWS = [
  "radial-gradient(circle at 75% 22%, var(--vf-gold-soft), transparent 58%)",
  "radial-gradient(circle at 25% 75%, var(--vf-sage-soft), transparent 58%)",
  "radial-gradient(circle at 78% 72%, var(--vf-forest-soft), transparent 60%)",
  "radial-gradient(circle at 24% 24%, var(--vf-gold-soft), transparent 56%)",
];

export default function MomentsReader() {
  const { preferences, updatePreference } = useReadingPreferences();
  const { theme, setTheme } = useTheme();
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const { getHighlight, setHighlight, removeHighlight } = useHighlights();
  const { getNotesForVerse } = useNotes();
  const { openNoteModal, openVerseCardModal, showToast } = useAppShell();

  const [filterId, setFilterId] = useState("featured");
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAppearance, setShowAppearance] = useState(false);
  const [showHighlightPalette, setShowHighlightPalette] = useState(false);
  const [detailsVerse, setDetailsVerse] = useState(null);

  const feedRef = useRef(null);
  const appearanceRef = useRef(null);
  const mobileAppearanceRef = useRef(null);
  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });

  useEffect(() => {
    if (!showAppearance && !showHighlightPalette) return;
    const handleOutside = (e) => {
      const target = e.target;
      const inDesktopPopover = appearanceRef.current?.contains(target);
      const inMobileSheet = mobileAppearanceRef.current?.contains(target);
      if (showAppearance && !inDesktopPopover && !inMobileSheet) {
        setShowAppearance(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        if (showAppearance || showHighlightPalette) {
          e.stopImmediatePropagation();
          setShowAppearance(false);
          setShowHighlightPalette(false);
        } else if (preferences.distractionFree) {
          updatePreference("distractionFree", false);
        }
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("keydown", handleEsc, { capture: true });
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleEsc, { capture: true });
    };
  }, [preferences.distractionFree, showAppearance, showHighlightPalette, updatePreference]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const initialBatch = generateShuffledMomentsBatch(filterId, 24, null, activeTxId);
      setSlides(initialBatch);
      setActiveIndex(0);
      if (feedRef.current) {
        feedRef.current.scrollTo({ top: 0, behavior: "instant" });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [activeTxId, filterId]);

  const handleReshuffle = useCallback(() => {
    const fresh = generateShuffledMomentsBatch(filterId, 24, null, activeTxId);
    setSlides(fresh);
    setActiveIndex(0);
    setShowHighlightPalette(false);
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
    showToast("Shuffled fresh Scripture Moments");
  }, [activeTxId, filterId, showToast]);

  const appendMoreShuffled = useCallback(() => {
    setSlides((prev) => {
      if (prev.length === 0) return prev;
      const lastKey = prev[prev.length - 1]?.key;
      const nextBatch = generateShuffledMomentsBatch(filterId, 24, lastKey, activeTxId);
      if (nextBatch.length === 0) return prev;
      const combined = [...prev, ...nextBatch];
      return combined.length > 220 ? combined.slice(combined.length - 180) : combined;
    });
  }, [activeTxId, filterId]);

  const handleFeedScroll = useCallback(() => {
    const container = feedRef.current;
    if (!container || container.clientHeight === 0 || slides.length === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    const clamped = Math.min(Math.max(idx, 0), slides.length - 1);
    setActiveIndex((prev) => {
      if (prev !== clamped) setShowHighlightPalette(false);
      return clamped;
    });
    if (clamped >= slides.length - 5) {
      appendMoreShuffled();
    }
  }, [appendMoreShuffled, slides.length]);

  const activeSlide = slides[activeIndex] || null;

  // Hydrate the active and next Moments slide in the user's selected translation via centralized service
  useEffect(() => {
    if (!activeSlide) return;
    const toHydrate = [activeSlide, slides[activeIndex + 1]].filter(
      (s) => s && s.translationId !== activeTxId
    );
    if (toHydrate.length === 0) return;
    let cancelled = false;
    Promise.all(
      toHydrate.map((s) =>
        loadPassage(
          { bookId: s.bookId, chapter: s.chapter, verse: s.verse },
          { translation: activeTxId, sourceMode: preferences.dataSourceMode || "auto" }
        ).then((res) => ({ slideId: s.slideId, res }))
      )
    ).then((results) => {
      if (cancelled) return;
      const patchMap = new Map();
      for (const { slideId, res } of results) {
        if (res?.status === "ok" && res.verses?.[0]) {
          patchMap.set(slideId, res.verses[0]);
        }
      }
      if (patchMap.size === 0) return;
      setSlides((prev) =>
        prev.map((s) => {
          const updated = patchMap.get(s.slideId);
          return updated ? { ...s, ...updated } : s;
        })
      );
    });

    return () => {
      cancelled = true;
    };
  }, [activeIndex, activeSlide, activeTxId, preferences.dataSourceMode, slides]);

  const stepToIndex = useCallback(
    (nextIdx) => {
      const container = feedRef.current;
      if (!container || slides.length === 0) return;
      const clamped = Math.min(Math.max(nextIdx, 0), slides.length - 1);
      container.scrollTo({
        top: clamped * container.clientHeight,
        behavior: "smooth",
      });
    },
    [slides.length]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") {
        e.preventDefault();
        stepToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") {
        e.preventDefault();
        stepToIndex(activeIndex - 1);
      } else if (e.key === " ") {
        e.preventDefault();
        stepToIndex(activeIndex + (e.shiftKey ? -1 : 1));
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleReshuffle();
      } else if (e.key === "Escape" && preferences.distractionFree) {
        updatePreference("distractionFree", false);
      } else if (e.key.toLowerCase() === "f") {
        updatePreference("distractionFree", !preferences.distractionFree);
      } else if (e.key.toLowerCase() === "b" && activeSlide) {
        if (isBookmarked(activeSlide.key)) {
          removeBookmark(activeSlide.key);
          showToast("Bookmark removed");
        } else {
          addBookmark(activeSlide, { collectionId: "favorites" });
          showToast(`Saved ${activeSlide.reference}`);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeIndex,
    activeSlide,
    addBookmark,
    handleReshuffle,
    isBookmarked,
    preferences.distractionFree,
    removeBookmark,
    showToast,
    stepToIndex,
    updatePreference,
  ]);

  const fontClass =
    preferences.fontFamily === "serif-lora"
      ? "font-scripture-lora"
      : preferences.fontFamily === "serif-georgia"
      ? "font-scripture-georgia"
      : preferences.fontFamily === "sans-clean"
      ? "font-scripture-sans"
      : "font-scripture-newsreader";

  const viewportHeightClass = preferences.distractionFree
    ? "h-dvh"
    : "h-[calc(100dvh-7.5rem)] md:h-[calc(100dvh-4rem)]";

  return (
    <div className={`relative w-full ${viewportHeightClass} overflow-hidden bg-[var(--vf-bg)]`}>
      {/* Floating Top Bar Inside Moments (Mobile 2-row ergonomic, Desktop single-row) */}
      <div className="pointer-events-none absolute top-3 sm:top-4 inset-x-0 z-20">
        <div className="w-[90%] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          {/* Row 1 on mobile: Shuffle + Aa/Focus */}
          <div className="flex items-center justify-between gap-2 md:flex-1 md:min-w-0">
            <div className="pointer-events-auto flex items-center gap-1.5 min-w-0 md:overflow-x-auto vf-no-scrollbar">
              <button
                type="button"
                onClick={handleReshuffle}
                title="Shuffle new verses (R)"
                className="shrink-0 inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 text-xs font-medium shadow-[var(--vf-shadow-soft)] hover:opacity-95 transition-opacity"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle</span>
              </button>

              {/* Desktop/Tablet inline filter strip */}
              {!preferences.distractionFree && (
                <div className="hidden md:flex items-center gap-1 rounded-full vf-glass p-0.5 shadow-[var(--vf-shadow-soft)]">
                  {MOMENTS_FILTERS.map((f) => {
                    const active = f.id === filterId;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterId(f.id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs transition-colors ${
                          active
                            ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                            : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Appearance & Distraction-Free */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0 relative">
              {!preferences.distractionFree && (
                <div className="relative" ref={appearanceRef}>
                  <button
                    type="button"
                    onClick={() => setShowAppearance((p) => !p)}
                    aria-label="Typography settings"
                    className="flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-full vf-glass text-xs font-medium text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)] hover:border-[var(--vf-gold)]"
                  >
                    <Type className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Aa</span>
                  </button>

                  {showAppearance && (
                    <div className="hidden md:block vf-animate-pop absolute right-0 mt-2 w-72 rounded-3xl vf-card p-4 shadow-[var(--vf-shadow-float)] z-30 space-y-3.5">
                      <MomentsAppearanceBody
                        preferences={preferences}
                        theme={theme}
                        setTheme={setTheme}
                        updatePreference={updatePreference}
                        onClose={() => setShowAppearance(false)}
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowAppearance(false);
                  updatePreference("distractionFree", !preferences.distractionFree);
                }}
                aria-label={
                  preferences.distractionFree
                    ? "Exit distraction-free mode"
                    : "Enter distraction-free mode"
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full vf-glass px-3 text-xs font-medium text-[var(--vf-text)] shadow-[var(--vf-shadow-soft)] hover:border-[var(--vf-gold)]"
              >
                {preferences.distractionFree ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Exit Focus</span>
                  </>
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Row 2 on Mobile: Full-Width Scrollable Topic Chips */}
          {!preferences.distractionFree && (
            <div className="pointer-events-auto flex md:hidden items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
              {MOMENTS_FILTERS.map((f) => {
                const active = f.id === filterId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterId(f.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs transition-colors vf-glass ${
                      active
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-medium"
                        : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Initial Loading */}
      {slides.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center gap-3 text-sm text-[var(--vf-muted)]">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--vf-gold)]" />
          <span>Gathering Scripture Moments...</span>
        </div>
      ) : (
        <div
          ref={feedRef}
          onScroll={handleFeedScroll}
          tabIndex={0}
          aria-label="Shuffled Scripture Moments Stream"
          className="h-full w-full overflow-y-scroll snap-y snap-mandatory vf-no-scrollbar focus:outline-none"
        >
          {slides.map((slide, idx) => {
            const bookmarked = isBookmarked(slide.key);
            const highlight = getHighlight(slide.key);
            const notes = getNotesForVerse(slide.key);
            const isLongVerse = slide.text.length > 220;
            const computedSize = isLongVerse
              ? Math.max(17, preferences.fontSize + 1)
              : Math.min(34, preferences.fontSize + 6);
            const glowIdx = (slide.bookOrder + slide.chapter + slide.verse) % AMBIENT_GLOWS.length;
            const isAdventSlide = slide.categoryLabel === "Advent & Christmas";
            const slideBackground = isAdventSlide
              ? "radial-gradient(circle at 50% 18%, var(--vf-gold-soft), transparent 56%), radial-gradient(circle at 80% 78%, var(--vf-crimson-soft), transparent 58%)"
              : AMBIENT_GLOWS[glowIdx];

            return (
              <section
                key={slide.slideId}
                aria-label={slide.reference}
                onClick={() => {
                  if (showHighlightPalette) setShowHighlightPalette(false);
                }}
                className="relative h-full w-full snap-start snap-always shrink-0 flex items-center justify-center pt-24 pb-10 md:py-16 overflow-hidden"
                style={{
                  backgroundImage: slideBackground,
                }}
              >
                <div className="w-[90%] mx-auto flex justify-center">
                  <div className="w-full max-w-2xl pr-12 sm:pr-16 md:pr-20 lg:pr-0 flex flex-col items-start md:items-center md:text-center">
                    {/* Single Subtle Topic Pill */}
                    <div className="mb-4 flex items-center md:justify-center">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--vf-text)] ${
                          isAdventSlide
                            ? "bg-[var(--vf-crimson-soft)] border border-[var(--vf-gold)]/45"
                            : "bg-[var(--vf-gold-soft)]"
                        }`}
                      >
                        <Sparkles
                          className={`h-3 w-3 text-[var(--vf-gold)] ${
                            isAdventSlide ? "vf-star-twinkle" : ""
                          }`}
                        />
                        {slide.categoryLabel || "Scripture"}
                      </span>
                    </div>

                    {/* Scripture Quote */}
                    <div
                      className={`w-full max-h-[52vh] overflow-y-auto vf-no-scrollbar rounded-3xl px-2 py-1 transition-colors ${
                        highlight ? `hl-${highlight.color} px-5 py-4` : ""
                      }`}
                    >
                      <blockquote
                        className={`${fontClass} vf-scripture-body text-[var(--vf-text)] leading-[1.64] tracking-[-0.01em]`}
                        style={{ fontSize: `${computedSize}px` }}
                      >
                        &ldquo;{slide.text}&rdquo;
                      </blockquote>
                    </div>

                    {/* Reference + Attribution + Direct Jump to Full Chapter */}
                    <div className="mt-6 flex flex-wrap items-center md:justify-center gap-3">
                      <span className="h-px w-8 bg-[var(--vf-gold)]" />
                      <cite className="not-italic text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[var(--vf-forest)]">
                        {slide.reference} · {slide.translation}
                      </cite>
                      <span className="hidden md:inline-block h-px w-8 bg-[var(--vf-gold)]" />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center md:justify-center gap-2">
                      <Link
                        href={`/read?book=${slide.bookId}&chapter=${slide.chapter}&verse=${slide.verse}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] bg-[var(--vf-surface-elevated)]/90 px-4 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-[0.98] transition-all"
                      >
                        <BookOpen className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                        <span>
                          Read {slide.bookName} {slide.chapter}
                        </span>
                      </Link>

                      {notes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => openNoteModal(slide, notes[0])}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--vf-sage)]/50 bg-[var(--vf-sage-soft)] px-3.5 py-1.5 text-xs text-[var(--vf-text)] active:scale-[0.98] transition-all"
                        >
                          <NotebookPen className="h-3 w-3 text-[var(--vf-sage)]" />
                          <span>
                            {notes.length} {notes.length === 1 ? "note" : "notes"}
                          </span>
                        </button>
                      )}
                    </div>

                    {idx === 0 && (
                      <button
                        type="button"
                        onClick={() => stepToIndex(1)}
                        className="mt-6 inline-flex items-center gap-1.5 text-xs text-[var(--vf-muted)] opacity-75 hover:opacity-100 hover:text-[var(--vf-text)] transition-all"
                      >
                        <span>Scroll down for next moment</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Right-Side Vertical Moments Action Rail */}
                <div className="absolute right-[5%] bottom-6 sm:bottom-8 z-10 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepToIndex(idx - 1)}
                    disabled={idx === 0}
                    aria-label="Previous moment"
                    className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full vf-glass text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-30 shadow-xs transition-colors"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>

                  <RailButton
                    icon={Bookmark}
                    label={bookmarked ? "Saved" : "Save"}
                    active={bookmarked}
                    fillIcon={bookmarked}
                    onClick={() => {
                      if (bookmarked) {
                        removeBookmark(slide.key);
                        showToast("Bookmark removed");
                      } else {
                        addBookmark(slide, { collectionId: "favorites" });
                        showToast(`Saved ${slide.reference}`);
                      }
                    }}
                  />

                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <RailButton
                      icon={Highlighter}
                      label="Highlight"
                      active={Boolean(highlight)}
                      onClick={() => setShowHighlightPalette((p) => !p)}
                    />
                    {showHighlightPalette && idx === activeIndex && (
                      <div className="vf-animate-pop absolute right-12 top-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full vf-glass px-3 py-2 shadow-[var(--vf-shadow-float)]">
                        {HIGHLIGHT_COLORS.map((color) => (
                          <button
                            key={color.id}
                            type="button"
                            aria-label={`Highlight ${color.label}`}
                            onClick={() => {
                              setHighlight(slide, color.id);
                              setShowHighlightPalette(false);
                              showToast(`Highlighted in ${color.label}`);
                            }}
                            className={`h-5 w-5 rounded-full border ${
                              highlight?.color === color.id
                                ? "border-[var(--vf-text)] scale-110"
                                : "border-black/15"
                            }`}
                            style={{ backgroundColor: color.swatch }}
                          />
                        ))}
                        {highlight && (
                          <button
                            type="button"
                            onClick={() => {
                              removeHighlight(slide.key);
                              setShowHighlightPalette(false);
                              showToast("Highlight cleared");
                            }}
                            className="ml-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <RailButton
                    icon={NotebookPen}
                    label="Note"
                    active={notes.length > 0}
                    onClick={() => openNoteModal(slide, notes[0] || null)}
                  />

                  <RailButton
                    icon={ImageIcon}
                    label="Card"
                    onClick={() => openVerseCardModal([slide], slide.reference)}
                  />

                  <RailButton
                    icon={Copy}
                    label="Copy"
                    onClick={async () => {
                      await copyToClipboard(
                        `"${slide.text}" — ${slide.reference} (${slide.translation})`
                      );
                      showToast(`Copied ${slide.reference}`);
                    }}
                  />

                  <RailButton
                    icon={Share2}
                    label="Share"
                    onClick={async () => {
                      const res = await shareContent({
                        title: slide.reference,
                        text: `"${slide.text}" — ${slide.reference} (${slide.translation})`,
                      });
                      if (res.ok && res.method === "clipboard") {
                        showToast(`Copied ${slide.reference} to share`);
                      }
                    }}
                  />

                  <RailButton
                    icon={Info}
                    label="Details"
                    onClick={() => setDetailsVerse(slide)}
                  />

                  <button
                    type="button"
                    onClick={() => stepToIndex(idx + 1)}
                    aria-label="Next moment"
                    className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full vf-glass text-[var(--vf-muted)] hover:text-[var(--vf-text)] shadow-xs transition-colors"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {detailsVerse && (
        <VerseDetailsModal
          verse={detailsVerse}
          onClose={() => setDetailsVerse(null)}
        />
      )}

      {/* Mobile Bottom Sheet for Moments Typography */}
      {showAppearance && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Moments Appearance"
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs vf-animate-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAppearance(false);
          }}
        >
          <div
            ref={mobileAppearanceRef}
            className="w-full max-h-[82dvh] overflow-y-auto vf-animate-sheet rounded-t-3xl vf-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--vf-border-strong)]" />
            <MomentsAppearanceBody
              preferences={preferences}
              theme={theme}
              setTheme={setTheme}
              updatePreference={updatePreference}
              onClose={() => setShowAppearance(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function MomentsAppearanceBody({
  preferences,
  theme,
  setTheme,
  updatePreference,
  onClose,
}) {
  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
          Moments Appearance
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-surface)]"
        >
          Done
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {[
          { id: "light", label: "Ivory", icon: Sun },
          { id: "dark", label: "Night", icon: Moon },
          { id: "system", label: "Auto", icon: Eye },
        ].map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border py-1.5 text-xs ${
                theme === opt.id
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {opt.label}
            </button>
          );
        })}
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-[var(--vf-muted)] mb-1">
          <span>Text Size</span>
          <span>{preferences.fontSize}px</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[16, 18, 20, 22, 24].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updatePreference("fontSize", sz)}
              className={`min-h-[40px] rounded-xl border text-xs ${
                preferences.fontSize === sz
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)]"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {[
          { id: "serif-newsreader", label: "Newsreader" },
          { id: "serif-lora", label: "Lora" },
          { id: "serif-georgia", label: "Georgia" },
          { id: "sans-clean", label: "Modern Sans" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => updatePreference("fontFamily", f.id)}
            className={`min-h-[40px] rounded-xl border text-xs ${
              preferences.fontFamily === f.id
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                : "border-[var(--vf-border)] text-[var(--vf-muted)]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div>
        <span className="block text-xs text-[var(--vf-muted)] mb-1">Translation</span>
        <div className="grid grid-cols-4 gap-1.5">
          {VERIFIED_TRANSLATIONS.slice(0, 4).map((tx) => {
            const active = resolveTranslationId(preferences.translation, { fallbackToDefault: true }) === tx.id;
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => updatePreference("translation", tx.id)}
                className={`min-h-[36px] rounded-xl border text-xs ${
                  active
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)]"
                }`}
              >
                {tx.abbreviation}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RailButton({ icon: Icon, label, active = false, fillIcon = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className="group flex flex-col items-center gap-0.5 active:scale-95 transition-transform"
    >
      <span
        className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full vf-glass shadow-xs transition-all group-hover:scale-105 ${
          active
            ? "border-[var(--vf-gold)] text-[var(--vf-gold)]"
            : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
        }`}
      >
        <Icon className="h-4 w-4" fill={fillIcon ? "currentColor" : "none"} />
      </span>
      <span className="hidden sm:block text-[10px] font-medium text-[var(--vf-muted)]">
        {label}
      </span>
    </button>
  );
}
