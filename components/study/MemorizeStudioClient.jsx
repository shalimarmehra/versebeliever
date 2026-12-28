"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  MEMORY_PACKS,
  QUIZ_CATEGORIES,
  buildRecognitionQuiz,
} from "@/data/memorizeAndQuiz";
import { getPassageFromDataset, loadPassage } from "@/lib/bible/bibleProvider";
import { formatVerseReference } from "@/lib/bible/bibleReferences";
import { getTranslationMeta, resolveTranslationId } from "@/lib/bible/bibleTranslations";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useMemorizeProgress } from "@/hooks/useMemorizeProgress";
import { useReadingPreferences } from "@/hooks/useReadingPreferences";
import { useIsHydrated } from "@/hooks/useLocalStorageValue";
import { useAppShell } from "@/components/shared/AppContext";
import { HindiCompanionBlock, HindiReferenceTag } from "@/components/shared/HindiCompanionBlock";

function maskWordForHint(word, aggressive = false) {
  const letters = word.replace(/[^a-zA-Z0-9’']/g, "");
  if (letters.length <= (aggressive ? 1 : 2)) return word;
  const first = word.slice(0, 1);
  const blanks = "_".repeat(Math.min(4, Math.max(1, letters.length - 1)));
  const trailing = word.match(/[.,;:!?—”"]+$/)?.[0] || "";
  return `${first}${blanks}${trailing}`;
}

export default function MemorizeStudioClient() {
  const { preferences } = useReadingPreferences();
  const { bookmarks } = useBookmarks();
  const {
    masteredIds,
    practiceCount,
    quizRoundsCompleted,
    quizCorrectTotal,
    quizAnsweredTotal,
    isMastered,
    toggleMastered,
    recordPractice,
    recordQuizRound,
  } = useMemorizeProgress();
  const hydrated = useIsHydrated();
  const { showToast } = useAppShell();

  const [studioTab, setStudioTab] = useState("memorize"); // "memorize" | "quiz"
  const [selectedPackId, setSelectedPackId] = useState(MEMORY_PACKS[0].id);
  const [cardIndex, setCardIndex] = useState(0);
  const [stage, setStage] = useState("read"); // "read" | "scaffold" | "recall"
  const [hintMode, setHintMode] = useState("first-letter"); // "first-letter" | "alternate"
  const [revealedWords, setRevealedWords] = useState({});
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [remotePassages, setRemotePassages] = useState({});
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Quiz state
  const [quizCategory, setQuizCategory] = useState("mixed");
  const [quizCount, setQuizCount] = useState(5);
  const [quizSeed, setQuizSeed] = useState(1);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [roundScore, setRoundScore] = useState(0);
  const [roundFinished, setRoundFinished] = useState(false);

  const speechSupported =
    hydrated && typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const packsWithBookmarks = useMemo(() => {
    const savedPackItems = hydrated
      ? bookmarks.slice(0, 12).map((bm) => ({
          id: `mem-bm-${bm.bookId}-${bm.chapter}-${bm.verse}`,
          badge: bm.reference,
          hint: "Saved from your Bookmarks",
          bookId: bm.bookId,
          chapter: bm.chapter,
          verse: bm.verse,
          directText: bm.text,
          directRef: bm.reference,
        }))
      : [];

    if (savedPackItems.length === 0) return MEMORY_PACKS;
    return [
      ...MEMORY_PACKS,
      {
        id: "saved-bookmarks",
        title: "Saved Verses",
        subtitle: `${savedPackItems.length} Bookmarked`,
        description: "Verses you personally bookmarked while reading.",
        items: savedPackItems,
      },
    ];
  }, [bookmarks, hydrated]);

  const activePack = useMemo(
    () =>
      packsWithBookmarks.find((p) => p.id === selectedPackId) ||
      packsWithBookmarks[0],
    [packsWithBookmarks, selectedPackId]
  );

  const safeIndex =
    activePack.items.length > 0
      ? Math.min(Math.max(cardIndex, 0), activePack.items.length - 1)
      : 0;
  const activeItem = activePack.items[safeIndex];
  const itemSig = activeItem
    ? `${activeTxId}:${activeItem.bookId}:${activeItem.chapter}:${activeItem.verse}:${activeItem.endVerse || activeItem.verse}`
    : "";

  useEffect(() => {
    if (!hydrated || !activeItem?.bookId) return;
    let cancelled = false;
    loadPassage(activeItem, {
      translation: activeTxId,
      sourceMode: preferences.dataSourceMode || "auto",
    }).then((res) => {
      if (!cancelled && res?.status === "ok") {
        setRemotePassages((prev) => ({ ...prev, [itemSig]: res }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeItem, activeTxId, hydrated, itemSig, preferences.dataSourceMode]);

  const resolvedItem = useMemo(() => {
    if (!activeItem) return null;
    const lookupTx = hydrated ? activeTxId : "ENGWEBP";
    const opts = { skipCustom: !hydrated, skipClientCache: !hydrated };
    const passage =
      (hydrated ? remotePassages[itemSig] : null) ||
      getPassageFromDataset(activeItem, lookupTx, opts) ||
      getPassageFromDataset(activeItem, "ENGWEBP", opts);

    const refText =
      passage?.reference ||
      activeItem.directRef ||
      formatVerseReference({
        bookId: activeItem.bookId,
        chapter: activeItem.chapter,
        verse: activeItem.verse,
        endVerse: activeItem.endVerse,
      });

    return {
      text: passage?.text || activeItem.directText || "",
      reference: refText,
      translation: passage?.translation || activeTxAbbr,
    };
  }, [activeItem, activeTxAbbr, activeTxId, hydrated, itemSig, remotePassages]);

  const words = useMemo(() => {
    if (!resolvedItem?.text) return [];
    return resolvedItem.text.split(/\s+/).filter(Boolean);
  }, [resolvedItem]);

  const quizQuestions = useMemo(
    () => buildRecognitionQuiz(quizCategory, quizCount, quizSeed),
    [quizCategory, quizCount, quizSeed]
  );
  const currentQuestion = quizQuestions[qIndex] || quizQuestions[0];

  const handleToggleAudio = () => {
    if (!speechSupported || !resolvedItem?.text) return;
    if (isSpeaking) {
      stopAudio();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${resolvedItem.text}. ${resolvedItem.reference}`
    );
    utter.rate = 0.94;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleSelectPack = (packId) => {
    stopAudio();
    setSelectedPackId(packId);
    setCardIndex(0);
    setStage("read");
    setRevealedWords({});
    setRecallRevealed(false);
  };

  const handleMoveCard = (delta) => {
    if (!activePack.items.length) return;
    stopAudio();
    setCardIndex((prev) => (prev + delta + activePack.items.length) % activePack.items.length);
    setStage("read");
    setRevealedWords({});
    setRecallRevealed(false);
  };

  const handleSelectAnswer = (opt) => {
    if (selectedOption !== null) return;
    setSelectedOption(opt);
    if (opt === currentQuestion.answer) {
      setRoundScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= quizQuestions.length) {
      recordQuizRound(roundScore, quizQuestions.length);
      setRoundFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleRestartQuiz = (nextCategory = quizCategory, nextCount = quizCount) => {
    setQuizCategory(nextCategory);
    setQuizCount(nextCount);
    setQuizSeed((s) => s + 1);
    setQIndex(0);
    setSelectedOption(null);
    setRoundScore(0);
    setRoundFinished(false);
  };

  const packMasteredCount = activePack.items.filter((i) => isMastered(i.id)).length;
  const quizAccuracy =
    quizAnsweredTotal > 0 ? Math.round((quizCorrectTotal / quizAnsweredTotal) * 100) : 0;

  return (
    <div className="vf-container vf-page-shell space-y-5 sm:space-y-6">
      {/* Compact Header + Stats + Mode Toggle */}
      <section className="rounded-3xl vf-card p-4 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-muted)] hover:text-[var(--vf-text)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
              Memorize &amp; Quiz
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3 py-1">
              <Award className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <strong className="font-medium text-[var(--vf-text)]">{masteredIds.length}</strong>
              <span className="text-[var(--vf-muted)]">mastered</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)]/70 px-3 py-1">
              <strong className="font-medium text-[var(--vf-text)]">{quizRoundsCompleted}</strong>
              <span className="text-[var(--vf-muted)]">
                rounds{quizAnsweredTotal > 0 ? ` · ${quizAccuracy}%` : ""}
              </span>
            </span>
          </div>
        </div>

        {/* Clean 2-Tab Mode Switch */}
        <div
          className="grid grid-cols-2 sm:inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-1"
          role="tablist"
          aria-label="Practice mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === "memorize"}
            onClick={() => {
              setStudioTab("memorize");
            }}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-4 py-1 text-xs sm:text-sm font-medium transition-all ${
              studioTab === "memorize"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Memorize</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioTab === "quiz"}
            onClick={() => {
              stopAudio();
              setStudioTab("quiz");
            }}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-4 py-1 text-xs sm:text-sm font-medium transition-all ${
              studioTab === "quiz"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Quiz</span>
          </button>
        </div>
      </section>

      {/* ==================== TAB 1: MEMORIZATION TRAINER ==================== */}
      {studioTab === "memorize" && (
        <section className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-5 lg:space-y-0 items-start">
          {/* Mobile Horizontal Scrollable Pack Strip */}
          <div className="lg:hidden -mx-1 px-1 flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5">
            {packsWithBookmarks.map((pack) => {
              const active = pack.id === activePack.id;
              const doneInPack = pack.items.filter((i) => isMastered(i.id)).length;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleSelectPack(pack.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/70 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-[var(--vf-muted)]"
                  }`}
                >
                  <span>{pack.title}</span>
                  <span className="text-[10px] opacity-75">
                    {doneInPack}/{pack.items.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Slim Left Pack Rail */}
          <div className="hidden lg:block lg:col-span-4 space-y-2">
            {packsWithBookmarks.map((pack) => {
              const active = pack.id === activePack.id;
              const doneInPack = pack.items.filter((i) => isMastered(i.id)).length;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleSelectPack(pack.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition-all ${
                    active
                      ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/50"
                      : "border-[var(--vf-border)] vf-card hover:border-[var(--vf-gold)]/55"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif-display text-lg font-medium text-[var(--vf-text)]">
                      {pack.title}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--vf-forest)]">
                      {doneInPack}/{pack.items.length}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--vf-muted)] mt-0.5 line-clamp-1">
                    {pack.subtitle} · {pack.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Practice Card */}
          <div className="lg:col-span-8 rounded-3xl vf-card p-4 sm:p-6 space-y-4">
            {/* Pack Progress Header */}
            <div className="space-y-2 pb-3 border-b border-[var(--vf-border)]">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-medium text-[var(--vf-gold)]">
                    {activePack.title} · {safeIndex + 1}/{activePack.items.length}
                    {packMasteredCount > 0 ? ` · ${packMasteredCount} mastered` : ""}
                  </span>
                  <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)] leading-tight">
                    {activeItem?.badge}
                    {activeItem?.bookId && (
                      <HindiReferenceTag
                        bookId={activeItem.bookId}
                        chapter={activeItem.chapter}
                        verse={activeItem.verse}
                        className="text-sm sm:text-base font-normal block sm:inline mt-0.5 sm:mt-0"
                      />
                    )}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={handleToggleAudio}
                      aria-label={isSpeaking ? "Stop verse audio" : "Listen to verse"}
                      title={isSpeaking ? "Stop" : "Listen"}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        isSpeaking
                          ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                          : "border-[var(--vf-border)] bg-[var(--vf-surface)] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                      }`}
                    >
                      {isSpeaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                  )}

                  {activeItem?.bookId && (
                    <Link
                      href={`/read?book=${activeItem.bookId}&chapter=${activeItem.chapter}&verse=${activeItem.verse}`}
                      aria-label="Open full chapter"
                      title="Open chapter"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] text-[var(--vf-forest)] hover:border-[var(--vf-gold)] transition-colors"
                    >
                      <BookOpen className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </div>

              {/* Hairline Pack Position Bar */}
              <div className="h-1 w-full rounded-full bg-[var(--vf-surface)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--vf-gold)] transition-all duration-300"
                  style={{
                    width: `${Math.round(((safeIndex + 1) / Math.max(1, activePack.items.length)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Single-Row 3-Step Segmented Difficulty Control */}
            <div
              className="grid grid-cols-3 gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-1"
              role="group"
              aria-label="Memorization stage"
            >
              {[
                { id: "read", label: "1. Read" },
                { id: "scaffold", label: "2. Hints" },
                { id: "recall", label: "3. Recall" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={stage === s.id}
                  onClick={() => {
                    setStage(s.id);
                    setRevealedWords({});
                    setRecallRevealed(false);
                    if (s.id !== "read") recordPractice();
                  }}
                  className={`min-h-[34px] rounded-full px-2 py-1 text-[11px] sm:text-xs font-medium transition-colors ${
                    stage === s.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                      : "text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Concise Key Anchor Line */}
            {activeItem?.hint && (
              <p className="text-xs text-[var(--vf-forest)] bg-[var(--vf-forest-soft)] rounded-xl px-3 py-2">
                <strong>Key Anchor:</strong> {activeItem.hint}
              </p>
            )}

            {/* Stage 1: Full Read + Hindi Companion */}
            {stage === "read" && (
              <div className="rounded-2xl bg-[var(--vf-surface)]/45 border border-[var(--vf-border)] p-4 sm:p-5 space-y-3">
                <blockquote className="font-scripture-newsreader text-base sm:text-xl leading-relaxed text-[var(--vf-text)]">
                  &ldquo;{resolvedItem?.text || "Loading Scripture verse..."}&rdquo;
                </blockquote>
                {activeItem?.bookId && (
                  <HindiCompanionBlock
                    bookId={activeItem.bookId}
                    chapter={activeItem.chapter}
                    verse={activeItem.verse}
                    primaryTranslationId={activeTxId}
                    compact
                  />
                )}
                <p className="text-xs font-medium text-[var(--vf-muted)]">
                  {resolvedItem?.reference} · {resolvedItem?.translation}
                </p>
              </div>
            )}

            {/* Stage 2: First-Letter & Alternating Word Blanks */}
            {stage === "scaffold" && (
              <div className="rounded-2xl bg-[var(--vf-surface)]/45 border border-[var(--vf-border)] p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-bg)] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setHintMode("first-letter");
                        setRevealedWords({});
                      }}
                      className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                        hintMode === "first-letter"
                          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                          : "text-[var(--vf-muted)]"
                      }`}
                    >
                      1st Letters
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHintMode("alternate");
                        setRevealedWords({});
                      }}
                      className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                        hintMode === "alternate"
                          ? "bg-[var(--vf-gold-soft)] text-[var(--vf-text)]"
                          : "text-[var(--vf-muted)]"
                      }`}
                    >
                      50% Blanks
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRevealedWords({})}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 leading-relaxed font-scripture-newsreader text-base sm:text-lg">
                  {words.map((word, idx) => {
                    const isHidden =
                      hintMode === "first-letter"
                        ? word.replace(/[^a-zA-Z0-9’']/g, "").length > 1 && !revealedWords[idx]
                        : idx % 2 === 1 && !revealedWords[idx];
                    if (!isHidden) {
                      return (
                        <span key={idx} className="text-[var(--vf-text)] px-0.5">
                          {word}
                        </span>
                      );
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setRevealedWords((prev) => ({ ...prev, [idx]: true }))
                        }
                        className="rounded-lg border border-dashed border-[var(--vf-gold)]/70 bg-[var(--vf-gold-soft)]/55 px-2 py-0.5 text-sm font-sans text-[var(--vf-forest)] active:scale-95 transition-transform"
                      >
                        {maskWordForHint(word, hintMode === "first-letter")}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[var(--vf-muted)]">
                  Tap any masked word to peek · {resolvedItem?.reference}
                </p>
              </div>
            )}

            {/* Stage 3: Pure Spoken Recall Check */}
            {stage === "recall" && (
              <div className="rounded-2xl bg-[var(--vf-surface)]/45 border border-[var(--vf-border)] p-4 sm:p-5 space-y-3.5">
                <div className="text-center space-y-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--vf-gold)]">
                    Recite From Memory
                  </span>
                  <p className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)]">
                    {resolvedItem?.reference}
                  </p>
                </div>

                {recallRevealed ? (
                  <div className="rounded-2xl bg-[var(--vf-bg)] border border-[var(--vf-border)] p-4 space-y-2.5">
                    <p className="font-scripture-newsreader text-base sm:text-lg leading-relaxed text-[var(--vf-text)]">
                      &ldquo;{resolvedItem?.text}&rdquo;
                    </p>
                    {activeItem?.bookId && (
                      <HindiCompanionBlock
                        bookId={activeItem.bookId}
                        chapter={activeItem.chapter}
                        verse={activeItem.verse}
                        primaryTranslationId={activeTxId}
                        compact
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setRecallRevealed(false)}
                      className="inline-flex items-center gap-1 text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide Again</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRecallRevealed(true)}
                    className="w-full min-h-[96px] rounded-2xl border border-dashed border-[var(--vf-gold)]/70 bg-[var(--vf-gold-soft)]/40 p-4 flex flex-col items-center justify-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)] transition-colors"
                  >
                    <Eye className="h-5 w-5 text-[var(--vf-gold)]" />
                    <span>Tap to Reveal &amp; Check Accuracy</span>
                  </button>
                )}
              </div>
            )}

            {/* Mobile Thumb-Zone Bottom Controls */}
            <div className="pt-2 border-t border-[var(--vf-border)] space-y-2">
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMoveCard(-1)}
                  aria-label="Previous card"
                  className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] active:scale-95 transition-all"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                <button
                  type="button"
                  aria-pressed={activeItem ? isMastered(activeItem.id) : false}
                  onClick={() => {
                    if (!activeItem) return;
                    const masteredNow = toggleMastered(activeItem.id);
                    showToast(
                      masteredNow
                        ? `Mastered ${resolvedItem?.reference}`
                        : `Unmarked ${resolvedItem?.reference}`
                    );
                  }}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-all active:scale-[0.99] ${
                    activeItem && isMastered(activeItem.id)
                      ? "bg-[var(--vf-sage)] text-white border-transparent"
                      : "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] hover:border-[var(--vf-forest)]"
                  }`}
                >
                  <Check className="h-4 w-4 shrink-0" />
                  <span>
                    {activeItem && isMastered(activeItem.id) ? "Mastered" : "Mark Mastered"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMoveCard(1)}
                  aria-label="Next card"
                  className="inline-flex h-10 items-center justify-center gap-1 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-3.5 text-xs font-medium hover:opacity-95 active:scale-95 transition-all"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--vf-muted)] px-1">
                <span>Practice sessions: {practiceCount}</span>
                <span>
                  Card {safeIndex + 1} of {activePack.items.length}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 2: ON-THE-POINT QUIZ ==================== */}
      {studioTab === "quiz" && (
        <section className="space-y-4">
          {/* Compact Single-Row Topic & Length Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div
              className="flex items-center gap-1.5 overflow-x-auto vf-no-scrollbar pb-0.5"
              role="group"
              aria-label="Quiz topic"
            >
              {QUIZ_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={quizCategory === cat.id}
                  onClick={() => handleRestartQuiz(cat.id, quizCount)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    quizCategory === cat.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/65 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <div className="inline-flex rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] p-0.5 text-[11px]">
                {[5, 10].map((len) => (
                  <button
                    key={len}
                    type="button"
                    aria-pressed={quizCount === len}
                    onClick={() => handleRestartQuiz(quizCategory, len)}
                    className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                      quizCount === len
                        ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                        : "text-[var(--vf-muted)]"
                    }`}
                  >
                    {len} Qs
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleRestartQuiz(quizCategory, quizCount)}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>New Round</span>
              </button>
            </div>
          </div>

          {roundFinished ? (
            <div className="rounded-3xl vf-card p-6 sm:p-8 text-center space-y-4 border border-[var(--vf-gold)]/45 max-w-2xl mx-auto">
              <Award className="h-9 w-9 text-[var(--vf-gold)] mx-auto" />
              <div className="space-y-1">
                <h2 className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--vf-text)]">
                  Score: {roundScore} / {quizQuestions.length}
                </h2>
                <p className="text-xs font-medium text-[var(--vf-gold)]">
                  {Math.round((roundScore / Math.max(1, quizQuestions.length)) * 100)}% accuracy
                </p>
              </div>
              <p className="text-xs sm:text-sm text-[var(--vf-muted)] max-w-md mx-auto leading-relaxed">
                {roundScore >= Math.ceil(quizQuestions.length * 0.8)
                  ? "Sharp recall! Key promises, names, and chapters are sticking clearly."
                  : "Steady progress—review the explanations or tap Memorize for quick reinforcement."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleRestartQuiz(quizCategory, quizCount)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2 text-xs font-medium hover:opacity-95"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudioTab("memorize")}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] px-4 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                >
                  <span>Open Memorize Cards</span>
                </button>
              </div>
            </div>
          ) : (
            currentQuestion && (
              <div className="rounded-3xl vf-card p-4 sm:p-6 space-y-4 max-w-2xl mx-auto">
                {/* Quiz Question Progress */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--vf-gold)]">
                      {currentQuestion.topic} · Q{qIndex + 1}/{quizQuestions.length}
                    </span>
                    <span className="text-[var(--vf-muted)]">Score: {roundScore}</span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-[var(--vf-surface)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--vf-gold)] transition-all duration-300"
                      style={{
                        width: `${Math.round(((qIndex + 1) / Math.max(1, quizQuestions.length)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <h2 className="font-serif-display text-lg sm:text-2xl font-medium text-[var(--vf-text)] leading-snug">
                  {currentQuestion.prompt}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const picked = selectedOption === opt;
                    const isCorrect = opt === currentQuestion.answer;
                    let cls =
                      "border-[var(--vf-border)] bg-[var(--vf-surface)]/50 hover:border-[var(--vf-gold)] text-[var(--vf-text)]";
                    if (selectedOption !== null) {
                      if (isCorrect) {
                        cls =
                          "border-[var(--vf-sage)] bg-[var(--vf-sage-soft)] text-[var(--vf-text)] ring-1 ring-[var(--vf-sage)]";
                      } else if (picked && !isCorrect) {
                        cls =
                          "border-[var(--vf-crimson)] bg-[var(--vf-crimson-soft)] text-[var(--vf-text)]";
                      } else {
                        cls =
                          "border-[var(--vf-border)] opacity-55 text-[var(--vf-muted)]";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => handleSelectAnswer(opt)}
                        className={`min-h-[48px] rounded-2xl border px-3.5 py-3 text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between gap-2 active:scale-[0.99] ${cls}`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--vf-bg)]/80 text-[10px] font-semibold text-[var(--vf-muted)]">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </span>
                        {selectedOption !== null && isCorrect && (
                          <Check className="h-4 w-4 shrink-0 text-[var(--vf-sage)]" />
                        )}
                        {selectedOption !== null && picked && !isCorrect && (
                          <X className="h-4 w-4 shrink-0 text-[var(--vf-crimson)]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-2xl bg-[var(--vf-surface)]/75 border border-[var(--vf-border)] p-3.5 sm:p-4 space-y-3 vf-animate-pop">
                    <p className="text-xs sm:text-sm text-[var(--vf-text)] leading-relaxed">
                      <strong className="text-[var(--vf-forest)]">
                        {selectedOption === currentQuestion.answer
                          ? "Correct — "
                          : `Answer: ${currentQuestion.answer} — `}
                      </strong>
                      {currentQuestion.explanation}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/read?book=${currentQuestion.passageSpec.bookId}&chapter=${currentQuestion.passageSpec.chapter}&verse=${currentQuestion.passageSpec.verse}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--vf-forest)] hover:underline"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Read in Chapter</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-1.5 text-xs font-medium hover:opacity-95"
                      >
                        <span>
                          {qIndex + 1 >= quizQuestions.length ? "See Score" : "Next Question"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </section>
      )}
    </div>
  );
}
