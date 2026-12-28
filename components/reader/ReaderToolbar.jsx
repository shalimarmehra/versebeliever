"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  Hash,
  Languages,
  Maximize2,
  Minimize2,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  Type,
  Volume2,
  X,
} from "lucide-react";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useTheme } from "@/hooks/useTheme";
import { useAppShell } from "@/components/shared/AppContext";
import {
  DEFAULT_TRANSLATION_ID,
  HINDI_TRANSLATION_ID,
  VERIFIED_TRANSLATIONS,
  getTranslationMeta,
  resolveTranslationId,
} from "@/lib/bible/bibleTranslations";

export default function ReaderToolbar({
  activeBook,
  activeChapter,
  activeVerse,
  scrollProgress,
  verseCountInActiveChapter,
  canGoPrev,
  canGoNext,
  onPrevChapter,
  onNextChapter,
  onJumpToVerse,
  isAudioOpen = false,
  hideMobileBottomDock = false,
  isActiveChapterCompleted = false,
  onToggleActiveChapterCompleted,
  onToggleAudio,
  onOpenCompare,
}) {
  const { preferences, updatePreference } = useReadingPreferences();
  const { theme, setTheme } = useTheme();
  const { openBookSelector, openSearch, showToast } = useAppShell();

  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showJumpMenu, setShowJumpMenu] = useState(false);
  const [showTranslationMenu, setShowTranslationMenu] = useState(false);
  const [jumpValue, setJumpValue] = useState("");
  const rightControlsRef = useRef(null);
  const jumpControlsRef = useRef(null);
  const mobileDockRef = useRef(null);
  const mobileJumpRef = useRef(null);
  const mobileTxRef = useRef(null);
  const mobileSettingsRef = useRef(null);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxMeta = getTranslationMeta(activeTxId) || VERIFIED_TRANSLATIONS[0];
  const isPrimaryHindi = activeTxId === HINDI_TRANSLATION_ID;
  const showHindiChapters = preferences.showHindiInChapters !== false;

  useEffect(() => {
    if (!showSettingsMenu && !showJumpMenu && !showTranslationMenu) return;
    const handleOutside = (e) => {
      const target = e.target;
      const inRight = rightControlsRef.current?.contains(target);
      const inJump = jumpControlsRef.current?.contains(target);
      const inMobileDock = mobileDockRef.current?.contains(target);
      const inMobileSheet =
        mobileJumpRef.current?.contains(target) ||
        mobileTxRef.current?.contains(target) ||
        mobileSettingsRef.current?.contains(target);
      if (!inRight && !inJump && !inMobileDock && !inMobileSheet) {
        setShowSettingsMenu(false);
        setShowJumpMenu(false);
        setShowTranslationMenu(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setShowSettingsMenu(false);
        setShowJumpMenu(false);
        setShowTranslationMenu(false);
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
  }, [showJumpMenu, showSettingsMenu, showTranslationMenu]);

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const num = Number(jumpValue);
    if (num >= 1) {
      onJumpToVerse?.(num);
      setShowJumpMenu(false);
      setJumpValue("");
    }
  };

  if (preferences.distractionFree) {
    return (
      <>
        {preferences.showReadingProgress && (
          <div
            aria-hidden="true"
            className="fixed top-0 left-0 right-0 z-40 h-[2px] bg-transparent"
          >
            <div
              className="h-full bg-[var(--vf-gold)] transition-all duration-200"
              style={{ width: `${Math.round(scrollProgress * 100)}%` }}
            />
          </div>
        )}

        <div className="fixed top-3 sm:top-4 right-[5%] z-40 flex items-center gap-1 rounded-full vf-glass px-2 py-1 shadow-[var(--vf-shadow-soft)]">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={onPrevChapter}
            aria-label="Previous chapter"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="px-1 text-xs font-medium text-[var(--vf-muted)] tabular-nums">
            {activeBook?.shortName || "John"} {activeChapter}
            {activeVerse ? `:${activeVerse}` : ""}
          </span>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={onNextChapter}
            aria-label="Next chapter"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <span className="h-3.5 w-px bg-[var(--vf-border-strong)] mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => updatePreference("distractionFree", false)}
            aria-label="Exit distraction-free mode"
            title="Exit Focus (Esc or F)"
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="sticky top-14 md:top-16 z-20 vf-glass border-b border-[var(--vf-border)]/70">
        <div className="vf-container flex h-11 sm:h-12 items-center justify-between gap-1.5 sm:gap-3">
          {/* Left: Calm Editorial Chapter & Verse Locator */}
          <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={onPrevChapter}
              aria-label="Previous chapter"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                openBookSelector({
                  bookId: activeBook?.id || "john",
                  chapter: activeChapter || 1,
                })
              }
              className="inline-flex min-w-0 max-w-[132px] sm:max-w-[220px] md:max-w-none items-center gap-1 rounded-full px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-medium text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80 transition-colors"
            >
              <span className="font-serif-display text-sm sm:text-base tracking-tight truncate">
                {activeBook?.name || "John"} {activeChapter}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--vf-muted)] shrink-0" />
            </button>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={onNextChapter}
              aria-label="Next chapter"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Clickable Verse Position (Desktop inline Jump-to-Verse) */}
            <div className="hidden md:block relative shrink-0" ref={jumpControlsRef}>
              <button
                type="button"
                onClick={() => {
                  setShowJumpMenu((p) => !p);
                  setShowSettingsMenu(false);
                }}
                title="Jump to a verse"
                aria-expanded={showJumpMenu}
                className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/70 transition-colors tabular-nums"
              >
                <span>v.{activeVerse || 1}</span>
                {verseCountInActiveChapter ? (
                  <span className="hidden sm:inline opacity-65">
                    / {verseCountInActiveChapter}
                  </span>
                ) : null}
              </button>

              {/* Desktop Inline Jump Popover */}
              {showJumpMenu && (
                <form
                  onSubmit={handleJumpSubmit}
                  className="hidden md:block vf-animate-pop absolute left-0 mt-2 w-56 rounded-2xl vf-card p-3 shadow-[var(--vf-shadow-float)] z-30 space-y-2"
                >
                  <label
                    htmlFor="vf-jump-verse-desktop"
                    className="block text-xs font-medium text-[var(--vf-text)]"
                  >
                    Jump to verse (1–{verseCountInActiveChapter || "?"})
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="vf-jump-verse-desktop"
                      type="number"
                      min={1}
                      max={verseCountInActiveChapter || 176}
                      autoFocus
                      value={jumpValue}
                      onChange={(e) => setJumpValue(e.target.value)}
                      placeholder="e.g. 16"
                      className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-2.5 py-1.5 text-sm text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3 py-1.5 text-xs font-medium hover:opacity-95 active:scale-95 transition-all"
                    >
                      Go
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right: Translation + Search + Editorial Controls */}
          <div className="flex items-center gap-1 relative shrink-0" ref={rightControlsRef}>
            <button
              type="button"
              onClick={() => {
                setShowSettingsMenu(false);
                setShowTranslationMenu(false);
                setShowJumpMenu(false);
                openSearch();
              }}
              aria-label="Search Scripture in English, Hindi, or Hinglish"
              title="Search (Word, Hinglish, Ref)"
              className="flex h-8 w-8 md:w-auto md:px-2.5 items-center justify-center gap-1 rounded-full text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80 active:scale-95 transition-all"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Search</span>
            </button>

            <button
              type="button"
              aria-pressed={showHindiChapters}
              onClick={() => {
                const nextVal = !showHindiChapters;
                updatePreference("showHindiInChapters", nextVal);
                showToast(
                  nextVal
                    ? isPrimaryHindi
                      ? "Showing English (WEB) below Hindi verses"
                      : "Showing हिन्दी (IRV) below English verses"
                    : "Bilingual chapter view turned off"
                );
              }}
              aria-label={
                showHindiChapters
                  ? "Hide companion translation below chapter verses"
                  : "Show Hindi translation below chapter verses"
              }
              title={
                showHindiChapters
                  ? isPrimaryHindi
                    ? "English + हिन्दी active"
                    : "हिन्दी + English active"
                  : "Show हिन्दी below each verse"
              }
              className={`hidden md:inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium active:scale-95 transition-all ${
                showHindiChapters
                  ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] border border-[var(--vf-gold)]/55"
                  : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80"
              }`}
            >
              <Languages className="h-3.5 w-3.5 text-[var(--vf-gold)] shrink-0" />
              <span>{isPrimaryHindi ? "EN" : "अ हिन्दी"}</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowTranslationMenu((p) => !p);
                  setShowSettingsMenu(false);
                  setShowJumpMenu(false);
                }}
                aria-label={`Select Bible translation (${activeTxMeta?.name || "WEB"})`}
                aria-expanded={showTranslationMenu}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] sm:text-xs font-semibold tracking-wide active:scale-95 transition-all ${
                  showTranslationMenu
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "text-[var(--vf-forest)] bg-[var(--vf-surface)]/75 hover:bg-[var(--vf-gold-soft)]"
                }`}
              >
                <span>{activeTxMeta?.abbreviation || "WEB"}</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </button>

              {showTranslationMenu && (
                <div className="hidden md:block vf-animate-pop absolute right-0 mt-2 w-80 rounded-3xl vf-card p-3.5 shadow-[var(--vf-shadow-float)] z-30">
                  <TranslationPickerList
                    activeTxId={activeTxId}
                    sourceMode={preferences.dataSourceMode || "auto"}
                    onSelect={(tx) => {
                      updatePreference("translation", tx.id);
                      if (tx.id !== DEFAULT_TRANSLATION_ID && preferences.dataSourceMode === "local") {
                        updatePreference("dataSourceMode", "auto");
                      }
                      setShowTranslationMenu(false);
                      showToast(`Switched to ${tx.name} (${tx.abbreviation})`);
                    }}
                    onClose={() => setShowTranslationMenu(false)}
                  />
                </div>
              )}
            </div>

            <div className="hidden md:block relative">
              <button
                type="button"
                onClick={() => {
                  setShowSettingsMenu((p) => !p);
                  setShowTranslationMenu(false);
                  setShowJumpMenu(false);
                }}
                aria-label="Reading typography and flow settings"
                aria-expanded={showSettingsMenu}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium active:scale-95 transition-all ${
                  showSettingsMenu
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80"
                }`}
              >
                <Type className="h-3.5 w-3.5" />
                <span>Aa</span>
              </button>

              {/* Desktop Appearance Popover */}
              {showSettingsMenu && (
                <div className="hidden md:block vf-animate-pop absolute right-0 mt-2 w-80 rounded-3xl vf-card p-4 shadow-[var(--vf-shadow-float)] z-30">
                  <AppearanceControls
                    preferences={preferences}
                    theme={theme}
                    setTheme={setTheme}
                    updatePreference={updatePreference}
                    activeTxId={activeTxId}
                    showToast={showToast}
                    isChapterCompleted={isActiveChapterCompleted}
                    onToggleChapterCompleted={onToggleActiveChapterCompleted}
                    onOpenAllTranslations={() => {
                      setShowSettingsMenu(false);
                      setShowTranslationMenu(true);
                    }}
                    onClose={() => setShowSettingsMenu(false)}
                    onToggleAudio={onToggleAudio}
                    onOpenCompare={onOpenCompare}
                  />
                </div>
              )}
            </div>

            {onToggleAudio && (
              <button
                type="button"
                onClick={onToggleAudio}
                aria-label={isAudioOpen ? "Close audio reader" : "Listen to chapter"}
                aria-pressed={isAudioOpen}
                title="Listen to chapter"
                className={`hidden md:flex h-8 w-8 items-center justify-center rounded-full active:scale-95 transition-all ${
                  isAudioOpen
                    ? "bg-[var(--vf-gold-soft)] text-[var(--vf-gold)]"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowSettingsMenu(false);
                setShowTranslationMenu(false);
                setShowJumpMenu(false);
                updatePreference("distractionFree", true);
              }}
              aria-label="Enter distraction-free reading mode"
              title="Focus mode (F)"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)]/80 active:scale-95 transition-all"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Delicate Chapter Reading Progress Hairline */}
        {preferences.showReadingProgress && (
          <div aria-hidden="true" className="h-[1.5px] w-full bg-transparent">
            <div
              className="h-full bg-[var(--vf-gold)] transition-all duration-200"
              style={{ width: `${Math.round(scrollProgress * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* One-Handed Mobile Reading Thumb Dock */}
      {!hideMobileBottomDock && (
        <div
          ref={mobileDockRef}
          className="md:hidden pointer-events-none fixed bottom-[calc(4.35rem+env(safe-area-inset-bottom))] inset-x-3 z-20 flex justify-center"
        >
          <div className="pointer-events-auto w-full max-w-md grid grid-cols-6 gap-0.5 rounded-2xl vf-glass border border-[var(--vf-border-strong)] p-1 shadow-[var(--vf-shadow-float)]">
            <ReaderDockButton
              icon={BookOpen}
              label={`${activeBook?.shortName || "Book"} ${activeChapter}`}
              onClick={() => {
                setShowSettingsMenu(false);
                setShowJumpMenu(false);
                setShowTranslationMenu(false);
                openBookSelector({
                  bookId: activeBook?.id || "john",
                  chapter: activeChapter || 1,
                });
              }}
            />

            <ReaderDockButton
              icon={Hash}
              label={`v.${activeVerse || 1}`}
              active={showJumpMenu}
              onClick={() => {
                setShowSettingsMenu(false);
                setShowTranslationMenu(false);
                setShowJumpMenu((p) => !p);
              }}
            />

            <ReaderDockButton
              icon={Search}
              label="Search"
              onClick={() => {
                setShowSettingsMenu(false);
                setShowJumpMenu(false);
                setShowTranslationMenu(false);
                openSearch();
              }}
            />

            <ReaderDockButton
              icon={Languages}
              label={isPrimaryHindi ? "English" : "हिन्दी"}
              active={showHindiChapters}
              onClick={() => {
                const nextVal = !showHindiChapters;
                updatePreference("showHindiInChapters", nextVal);
                showToast(
                  nextVal
                    ? isPrimaryHindi
                      ? "Showing English (WEB) below Hindi verses"
                      : "Showing हिन्दी (IRV) below English verses"
                    : "Bilingual chapter view turned off"
                );
              }}
            />

            <ReaderDockButton
              icon={Volume2}
              label={isAudioOpen ? "Audio" : "Listen"}
              active={isAudioOpen}
              onClick={() => onToggleAudio?.()}
              disabled={!onToggleAudio}
            />

            <ReaderDockButton
              icon={Type}
              label="Style"
              active={showSettingsMenu}
              onClick={() => {
                setShowJumpMenu(false);
                setShowTranslationMenu(false);
                setShowSettingsMenu((p) => !p);
              }}
            />
          </div>
        </div>
      )}

      {/* Mobile Jump-to-Verse Bottom Sheet with 1-Tap Verse Number Grid */}
      {showJumpMenu && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Jump to verse"
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs vf-animate-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowJumpMenu(false);
          }}
        >
          <div
            ref={mobileJumpRef}
            className="w-full max-h-[82dvh] flex flex-col vf-animate-sheet rounded-t-3xl vf-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4"
          >
            <div className="mx-auto h-1 w-9 rounded-full bg-[var(--vf-border-strong)]" />
            <div className="flex items-center justify-between">
              <div>
                <label
                  htmlFor="vf-jump-verse-mobile"
                  className="font-serif-display text-xl font-medium text-[var(--vf-text)]"
                >
                  Jump to Verse
                </label>
                <p className="text-xs text-[var(--vf-muted)] mt-0.5">
                  {activeBook?.name} {activeChapter} · Tap any verse number (1–
                  {verseCountInActiveChapter || "?"})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowJumpMenu(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]/60 text-[var(--vf-muted)] hover:text-[var(--vf-text)] hover:bg-[var(--vf-surface)] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleJumpSubmit} className="flex items-center gap-2">
              <input
                id="vf-jump-verse-mobile"
                type="number"
                inputMode="numeric"
                min={1}
                max={verseCountInActiveChapter || 176}
                value={jumpValue}
                onChange={(e) => setJumpValue(e.target.value)}
                placeholder="Or type verse # (e.g. 16)"
                className="flex-1 rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-bg)] px-4 py-2.5 text-base text-[var(--vf-text)] focus:outline-none focus:border-[var(--vf-gold)]"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-2xl bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 text-sm font-medium hover:opacity-95 active:scale-95 transition-all"
              >
                Go
              </button>
            </form>

            {Number(verseCountInActiveChapter) > 0 && (
              <div className="grid grid-cols-6 gap-2 overflow-y-auto max-h-[38dvh] pr-0.5">
                {Array.from(
                  { length: Number(verseCountInActiveChapter) },
                  (_, idx) => idx + 1
                ).map((vNum) => {
                  const isCurrent = Number(activeVerse || 1) === vNum;
                  return (
                    <button
                      key={vNum}
                      type="button"
                      onClick={() => {
                        onJumpToVerse?.(vNum);
                        setShowJumpMenu(false);
                        setJumpValue("");
                      }}
                      className={`min-h-[42px] rounded-xl border text-sm font-medium tabular-nums transition-all active:scale-95 ${
                        isCurrent
                          ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent shadow-xs"
                          : "border-[var(--vf-border)] bg-[var(--vf-bg)]/60 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                      }`}
                    >
                      {vNum}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Translation Selector Bottom Sheet */}
      {showTranslationMenu && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Bible translation"
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs vf-animate-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTranslationMenu(false);
          }}
        >
          <div
            ref={mobileTxRef}
            className="w-full max-h-[80dvh] overflow-y-auto vf-animate-sheet rounded-t-3xl vf-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--vf-border-strong)]" />
            <TranslationPickerList
              activeTxId={activeTxId}
              sourceMode={preferences.dataSourceMode || "auto"}
              onSelect={(tx) => {
                updatePreference("translation", tx.id);
                if (tx.id !== DEFAULT_TRANSLATION_ID && preferences.dataSourceMode === "local") {
                  updatePreference("dataSourceMode", "auto");
                }
                setShowTranslationMenu(false);
                showToast(`Switched to ${tx.name} (${tx.abbreviation})`);
              }}
              onClose={() => setShowTranslationMenu(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Appearance Bottom Sheet */}
      {showSettingsMenu && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reading typography and flow settings"
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-xs vf-animate-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSettingsMenu(false);
          }}
        >
          <div
            ref={mobileSettingsRef}
            className="w-full max-h-[82dvh] overflow-y-auto vf-animate-sheet rounded-t-3xl vf-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--vf-border-strong)]" />
            <AppearanceControls
              preferences={preferences}
              theme={theme}
              setTheme={setTheme}
              updatePreference={updatePreference}
              activeTxId={activeTxId}
              showToast={showToast}
              isChapterCompleted={isActiveChapterCompleted}
              onToggleChapterCompleted={onToggleActiveChapterCompleted}
              onOpenAllTranslations={() => {
                setShowSettingsMenu(false);
                setShowTranslationMenu(true);
              }}
              onClose={() => setShowSettingsMenu(false)}
              onToggleAudio={onToggleAudio}
              onOpenCompare={onOpenCompare}
            />
          </div>
        </div>
      )}
    </>
  );
}

function ReaderDockButton({ icon: Icon, label, active = false, disabled = false, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active || undefined}
      className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-medium transition-all active:scale-95 disabled:opacity-35 ${
        active
          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)] font-semibold"
          : "text-[var(--vf-text-soft)] hover:text-[var(--vf-text)]"
      }`}
    >
      <Icon className={`h-4 w-4 ${active ? "text-[var(--vf-gold)]" : ""}`} />
      <span className="truncate max-w-full leading-none">{label}</span>
    </button>
  );
}

function AppearanceControls({
  preferences,
  theme,
  setTheme,
  updatePreference,
  activeTxId,
  showToast,
  isChapterCompleted = false,
  onToggleChapterCompleted,
  onOpenAllTranslations,
  onClose,
  onToggleAudio,
  onOpenCompare,
}) {
  const fontSizes = [16, 18, 20, 22, 24];
  const stepFontSize = (delta) => {
    const idx = fontSizes.indexOf(preferences.fontSize);
    const currIdx = idx === -1 ? 2 : idx;
    const nextIdx = Math.min(fontSizes.length - 1, Math.max(0, currIdx + delta));
    updatePreference("fontSize", fontSizes[nextIdx]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Reading Studio &amp; Style
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-surface)]"
        >
          Done
        </button>
      </div>

      {/* Quick Translation Chips */}
      <div>
        <div className="flex items-center justify-between text-xs text-[var(--vf-muted)] mb-1.5">
          <span>Bible Version</span>
          {onOpenAllTranslations && (
            <button
              type="button"
              onClick={onOpenAllTranslations}
              className="text-[11px] font-medium text-[var(--vf-forest)] hover:underline"
            >
              All Versions →
            </button>
          )}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {VERIFIED_TRANSLATIONS.slice(0, 4).map((tx) => {
            const active = tx.id === activeTxId;
            return (
              <button
                key={tx.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  updatePreference("translation", tx.id);
                  if (tx.id !== DEFAULT_TRANSLATION_ID && preferences.dataSourceMode === "local") {
                    updatePreference("dataSourceMode", "auto");
                  }
                  showToast?.(`Switched to ${tx.name} (${tx.abbreviation})`);
                }}
                className={`min-h-[36px] rounded-xl border text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {tx.abbreviation}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme */}
      <div>
        <span className="block text-xs text-[var(--vf-muted)] mb-1.5">Theme</span>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "light", label: "Ivory", icon: Sun },
            { id: "dark", label: "Night", icon: Moon },
            { id: "system", label: "System", icon: Eye },
          ].map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={theme === opt.id}
                onClick={() => setTheme(opt.id)}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border py-1.5 text-xs transition-colors ${
                  theme === opt.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                    : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Size with A- / A+ */}
      <div>
        <div className="flex items-center justify-between text-xs text-[var(--vf-muted)] mb-1.5">
          <span>Font Size ({preferences.fontSize}px)</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepFontSize(-1)}
              disabled={preferences.fontSize <= 16}
              aria-label="Decrease font size"
              className="rounded-lg border border-[var(--vf-border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--vf-text)] disabled:opacity-35"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => stepFontSize(1)}
              disabled={preferences.fontSize >= 24}
              aria-label="Increase font size"
              className="rounded-lg border border-[var(--vf-border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--vf-text)] disabled:opacity-35"
            >
              A+
            </button>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {fontSizes.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={preferences.fontSize === size}
              onClick={() => updatePreference("fontSize", size)}
              className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors ${
                preferences.fontSize === size
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Font Family */}
      <div>
        <span className="block text-xs text-[var(--vf-muted)] mb-1.5">Typeface</span>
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
              aria-pressed={preferences.fontFamily === f.id}
              onClick={() => updatePreference("fontFamily", f.id)}
              className={`min-h-[40px] rounded-xl border px-2 text-xs transition-colors ${
                preferences.fontFamily === f.id
                  ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                  : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Line Spacing & Reading Width */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <span className="block text-xs text-[var(--vf-muted)] mb-1">Line Space</span>
          <div className="flex rounded-xl border border-[var(--vf-border)] p-0.5">
            {[
              { id: "compact", label: "Snug" },
              { id: "relaxed", label: "Calm" },
              { id: "airy", label: "Airy" },
            ].map((lh) => (
              <button
                key={lh.id}
                type="button"
                aria-pressed={preferences.lineHeight === lh.id}
                onClick={() => updatePreference("lineHeight", lh.id)}
                className={`flex-1 min-h-[34px] rounded-lg text-[11px] transition-colors ${
                  preferences.lineHeight === lh.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {lh.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs text-[var(--vf-muted)] mb-1">Column</span>
          <div className="flex rounded-xl border border-[var(--vf-border)] p-0.5">
            {[
              { id: "narrow", label: "S" },
              { id: "medium", label: "M" },
              { id: "wide", label: "L" },
            ].map((w) => (
              <button
                key={w.id}
                type="button"
                aria-pressed={preferences.readingWidth === w.id}
                onClick={() => updatePreference("readingWidth", w.id)}
                className={`flex-1 min-h-[34px] rounded-lg text-[11px] transition-colors ${
                  preferences.readingWidth === w.id
                    ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] font-medium"
                    : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scriptural Style & Quick Chapter Tools */}
      <div className="space-y-3 pt-2 border-t border-[var(--vf-border)]">
        <div>
          <span className="block text-xs text-[var(--vf-muted)] mb-1.5">Reading Layout</span>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: "verses", label: "Verse Lines" },
              { id: "prose", label: "Prose Flow" },
            ].map((layoutOpt) => {
              const active = (preferences.readingLayout || "verses") === layoutOpt.id;
              return (
                <button
                  key={layoutOpt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updatePreference("readingLayout", layoutOpt.id)}
                  className={`min-h-[36px] rounded-xl border text-xs transition-colors ${
                    active
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] border-transparent font-medium"
                      : "border-[var(--vf-border)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {layoutOpt.label}
                </button>
              );
            })}
          </div>
        </div>

        <ToggleRow
          label="Show Hindi below English (अ हिन्दी)"
          checked={preferences.showHindiInChapters !== false}
          onChange={(val) => updatePreference("showHindiInChapters", val)}
        />
        <ToggleRow
          label="Red-letter (Words of Jesus)"
          checked={preferences.redLetter !== false}
          onChange={(val) => updatePreference("redLetter", val)}
        />
        <ToggleRow
          label="Show study & translator notes"
          checked={preferences.showFootnotes !== false}
          onChange={(val) => updatePreference("showFootnotes", val)}
        />
        <ToggleRow
          label="Auto-load next chapter"
          checked={preferences.autoLoadNextChapter}
          onChange={(val) => updatePreference("autoLoadNextChapter", val)}
        />
        <ToggleRow
          label="Show verse numbers"
          checked={preferences.showVerseNumbers}
          onChange={(val) => updatePreference("showVerseNumbers", val)}
        />
        <ToggleRow
          label="Show chapter headings"
          checked={preferences.showChapterHeadings}
          onChange={(val) => updatePreference("showChapterHeadings", val)}
        />

        {(onToggleAudio || onOpenCompare || onToggleChapterCompleted) && (
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--vf-border)]">
            {onToggleChapterCompleted && (
              <button
                type="button"
                onClick={onToggleChapterCompleted}
                className={`col-span-2 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                  isChapterCompleted
                    ? "border-[var(--vf-sage)] bg-[var(--vf-sage-soft)] text-[var(--vf-text)]"
                    : "border-[var(--vf-border)] bg-[var(--vf-bg)]/65 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                }`}
              >
                <Check className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                <span>{isChapterCompleted ? "Chapter Marked Completed" : "Mark Chapter Complete"}</span>
              </button>
            )}
            {onToggleAudio && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onToggleAudio();
                }}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/65 px-3 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
                <span>Listen</span>
              </button>
            )}
            {onOpenCompare && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onOpenCompare();
                }}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-bg)]/65 px-3 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              >
                <Columns2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
                <span>Compare</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ToggleRow({ label, checked, onChange }) {
  const labelId = useId();
  return (
    <div className="flex items-center justify-between gap-3 min-h-[38px] text-xs text-[var(--vf-text-soft)]">
      <span
        id={labelId}
        onClick={() => onChange(!checked)}
        className="flex-1 cursor-pointer select-none py-1"
      >
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-[var(--vf-forest)]" : "bg-[var(--vf-border-strong)]"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full shadow-xs transition-transform ${
            checked
              ? "translate-x-6 bg-[var(--vf-accent-text)]"
              : "translate-x-1 bg-[var(--vf-surface-elevated)]"
          }`}
        />
      </button>
    </div>
  );
}

function TranslationPickerList({ activeTxId, sourceMode, onSelect, onClose }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-muted)]">
          Public Domain Translations
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-surface)]"
        >
          Done
        </button>
      </div>
      <div className="max-h-72 overflow-y-auto space-y-1.5 pr-0.5">
        {VERIFIED_TRANSLATIONS.map((tx) => {
          const active = tx.id === activeTxId;
          const offlineOnlyNotice = sourceMode === "local" && !tx.availability.hasCompleteLocal;
          return (
            <button
              key={tx.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(tx)}
              className={`w-full text-left rounded-2xl border px-3.5 py-2.5 transition-colors ${
                active
                  ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]"
                  : "border-[var(--vf-border)] bg-[var(--vf-bg)]/50 hover:border-[var(--vf-border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--vf-text)]">
                  {tx.name}
                </span>
                <span className="rounded-full bg-[var(--vf-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--vf-forest)] shrink-0">
                  {tx.abbreviation}
                </span>
              </div>
              <p className="text-[11px] text-[var(--vf-muted)] mt-0.5">
                {tx.license} •{" "}
                {tx.availability.hasCompleteLocal
                  ? "Complete Local + API"
                  : offlineOnlyNotice
                  ? "Switches out of Offline-Only"
                  : "Free Use Bible API"}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
