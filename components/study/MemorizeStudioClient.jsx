"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Trophy,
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

function maskWordForHint(word) {
  const letters = word.replace(/[^a-zA-Z0-9’']/g, "");
  if (letters.length <= 2) return word;
  const first = word.slice(0, 1);
  const blanks = "_".repeat(Math.min(5, Math.max(2, letters.length - 1)));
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
  const [revealedWords, setRevealedWords] = useState({});
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [remotePassages, setRemotePassages] = useState({});

  // Quiz state
  const [quizCategory, setQuizCategory] = useState("mixed");
  const [quizSeed, setQuizSeed] = useState(1);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [roundScore, setRoundScore] = useState(0);
  const [roundFinished, setRoundFinished] = useState(false);

  const activeTxId = resolveTranslationId(preferences.translation, {
    fallbackToDefault: true,
  });
  const activeTxAbbr = getTranslationMeta(activeTxId)?.abbreviation || "WEB";

  const packsWithBookmarks = useMemo(() => {
    const savedPackItems = hydrated
      ? bookmarks.slice(0, 12).map((bm) => ({
          id: `mem-bm-${bm.bookId}-${bm.chapter}-${bm.verse}`,
          badge: bm.reference,
          hint: "Saved from your Personal Bookmarks",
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
        title: "Your Saved Verses",
        subtitle: `${savedPackItems.length} Bookmarked Verses`,
        description: "Practice verses you personally saved while reading.",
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
    () => buildRecognitionQuiz(quizCategory, 5, quizSeed),
    [quizCategory, quizSeed]
  );
  const currentQuestion = quizQuestions[qIndex] || quizQuestions[0];

  const handleSelectPack = (packId) => {
    setSelectedPackId(packId);
    setCardIndex(0);
    setStage("read");
    setRevealedWords({});
    setRecallRevealed(false);
  };

  const handleMoveCard = (delta) => {
    if (!activePack.items.length) return;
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

  const handleRestartQuiz = (nextCategory = quizCategory) => {
    setQuizCategory(nextCategory);
    setQuizSeed((s) => s + 1);
    setQIndex(0);
    setSelectedOption(null);
    setRoundScore(0);
    setRoundFinished(false);
  };

  const packMasteredCount = activePack.items.filter((i) => isMastered(i.id)).length;

  return (
    <div className="vf-container vf-page-shell space-y-6 sm:space-y-8">
      {/* Header + Stats */}
      <section className="rounded-3xl vf-card p-5 sm:p-8 border border-[var(--vf-gold)]/40 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--vf-gold)]">
              <Brain className="h-3.5 w-3.5" />
              Quiet Practice Studio
            </span>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[var(--vf-text)]">
              Memorize &amp; Study Quiz
            </h1>
            <p className="text-sm text-[var(--vf-muted)] max-w-2xl leading-relaxed">
              Hide God&apos;s Word gently in your heart without stressful countdowns—step from full text
              to first-letter hints and recall checks, or enjoy calm recognition rounds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/competition"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-gold)]/55 bg-[var(--vf-gold-soft)]/55 px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)] transition-colors"
            >
              <Trophy className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <span>Competition Mode (3s Rule)</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs">
              <Award className="h-3.5 w-3.5 text-[var(--vf-gold)]" />
              <strong className="font-semibold text-[var(--vf-text)]">{masteredIds.length}</strong>
              <span className="text-[var(--vf-muted)]">mastered</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3.5 py-1.5 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--vf-sage)]" />
              <strong className="font-semibold text-[var(--vf-text)]">
                {quizRoundsCompleted}
              </strong>
              <span className="text-[var(--vf-muted)]">
                quiz rounds{quizAnsweredTotal > 0 ? ` (${Math.round((quizCorrectTotal / quizAnsweredTotal) * 100)}%)` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Studio Mode">
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === "memorize"}
            onClick={() => setStudioTab("memorize")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-all ${
              studioTab === "memorize"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>3-Step Verse Memorization</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioTab === "quiz"}
            onClick={() => setStudioTab("quiz")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-all ${
              studioTab === "quiz"
                ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)] shadow-xs"
                : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            <span>Bible Recognition Quiz</span>
          </button>
        </div>
      </section>

      {/* ==================== TAB 1: MEMORIZATION TRAINER ==================== */}
      {studioTab === "memorize" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Pack Chooser */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--vf-muted)] px-1">
              Select Study Pack
            </h2>
            <div className="space-y-2.5">
              {packsWithBookmarks.map((pack) => {
                const active = pack.id === activePack.id;
                const doneInPack = pack.items.filter((i) => isMastered(i.id)).length;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleSelectPack(pack.id)}
                    className={`w-full text-left rounded-2xl border p-4 transition-all ${
                      active
                        ? "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)]/55 shadow-xs"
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
                    <p className="text-[11px] font-medium text-[var(--vf-gold)] mt-0.5">
                      {pack.subtitle}
                    </p>
                    <p className="text-xs text-[var(--vf-muted)] mt-1 leading-relaxed">
                      {pack.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive Trainer */}
          <div className="lg:col-span-8 rounded-3xl vf-card p-6 sm:p-8 border border-[var(--vf-border)] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--vf-border)]">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--vf-gold)]">
                  Card {safeIndex + 1} of {activePack.items.length} · {packMasteredCount} mastered in pack
                </span>
                <h2 className="font-serif-display text-2xl font-medium text-[var(--vf-text)] mt-0.5">
                  {activeItem?.badge}
                  {activeItem?.bookId && (
                    <HindiReferenceTag
                      bookId={activeItem.bookId}
                      chapter={activeItem.chapter}
                      verse={activeItem.verse}
                      className="text-base sm:text-lg font-normal"
                    />
                  )}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMoveCard(-1)}
                  aria-label="Previous verse card"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveCard(1)}
                  aria-label="Next verse card"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface)] text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 3-Step Difficulty Ladder */}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Memorization stage">
              {[
                { id: "read", label: "1. Read & Anchor" },
                { id: "scaffold", label: "2. First-Letter Hints" },
                { id: "recall", label: "3. Recall Check" },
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
                  className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    stage === s.id
                      ? "bg-[var(--vf-forest)] text-[var(--vf-accent-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-surface)]/75 text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Hint Cue */}
            {activeItem?.hint && (
              <p className="rounded-xl bg-[var(--vf-forest-soft)] px-3.5 py-2 text-xs font-medium text-[var(--vf-forest)]">
                Anchor Hint: {activeItem.hint}
              </p>
            )}

            {/* Stage Display Area */}
            {stage === "read" && (
              <div className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-5 sm:p-6 space-y-3">
                <blockquote className="font-scripture-newsreader text-lg sm:text-xl leading-relaxed text-[var(--vf-text)]">
                  &ldquo;{resolvedItem?.text || "Loading Scripture verse..."}&rdquo;
                </blockquote>
                {activeItem?.bookId && (
                  <HindiCompanionBlock
                    bookId={activeItem.bookId}
                    chapter={activeItem.chapter}
                    verse={activeItem.verse}
                    primaryTranslationId={activeTxId}
                  />
                )}
                <p className="text-xs font-semibold text-[var(--vf-forest)]">
                  — {resolvedItem?.reference} ({resolvedItem?.translation})
                </p>
              </div>
            )}

            {stage === "scaffold" && (
              <div className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-5 sm:p-6 space-y-4">
                <p className="text-xs text-[var(--vf-muted)]">
                  Read aloud using the first-letter cues—tap any blanked word button to reveal it if stuck:
                </p>
                <div className="flex flex-wrap gap-1.5 leading-relaxed font-scripture-newsreader text-base sm:text-lg">
                  {words.map((word, idx) => {
                    const shouldHide = idx % 2 === 1 && !revealedWords[idx];
                    if (!shouldHide) {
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
                        className="rounded-lg border border-dashed border-[var(--vf-gold)]/70 bg-[var(--vf-gold-soft)]/55 px-2 py-0.5 text-sm font-sans text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)]"
                      >
                        {maskWordForHint(word)}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-semibold text-[var(--vf-forest)]">
                    {resolvedItem?.reference} ({resolvedItem?.translation})
                  </span>
                  <button
                    type="button"
                    onClick={() => setRevealedWords({})}
                    className="text-xs text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  >
                    Re-hide blanks
                  </button>
                </div>
              </div>
            )}

            {stage === "recall" && (
              <div className="rounded-2xl bg-[var(--vf-surface)]/55 border border-[var(--vf-border)] p-5 sm:p-6 space-y-4">
                <div className="text-center space-y-2 py-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                    Speak or Recite From Memory
                  </span>
                  <p className="font-serif-display text-2xl font-medium text-[var(--vf-text)]">
                    {resolvedItem?.reference}
                  </p>
                </div>

                {recallRevealed ? (
                  <div className="rounded-xl bg-[var(--vf-bg)] border border-[var(--vf-border)] p-4 space-y-2">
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
                    className="w-full min-h-[100px] rounded-2xl border border-dashed border-[var(--vf-gold)]/70 bg-[var(--vf-gold-soft)]/45 p-5 flex flex-col items-center justify-center gap-1.5 text-sm font-medium text-[var(--vf-forest)] hover:bg-[var(--vf-gold-soft)] transition-colors"
                  >
                    <Eye className="h-5 w-5 text-[var(--vf-gold)]" />
                    <span>Tap to Reveal Full Verse &amp; Check Accuracy</span>
                  </button>
                )}
              </div>
            )}

            {/* Trainer Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--vf-border)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={activeItem ? isMastered(activeItem.id) : false}
                  onClick={() => {
                    if (!activeItem) return;
                    const masteredNow = toggleMastered(activeItem.id);
                    showToast(
                      masteredNow
                        ? `Marked "${resolvedItem?.reference}" as Mastered!`
                        : `Unmarked "${resolvedItem?.reference}"`
                    );
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                    activeItem && isMastered(activeItem.id)
                      ? "bg-[var(--vf-sage)] text-white border-transparent"
                      : "border-[var(--vf-gold)] bg-[var(--vf-gold-soft)] text-[var(--vf-text)] hover:border-[var(--vf-forest)]"
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {activeItem && isMastered(activeItem.id)
                      ? "Mastered in Memory"
                      : "Mark Mastered"}
                  </span>
                </button>

                {activeItem && (
                  <Link
                    href={`/read?book=${activeItem.bookId}&chapter=${activeItem.chapter}&verse=${activeItem.verse}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3.5 py-2 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[var(--vf-forest)]" />
                    <span>Read Chapter</span>
                  </Link>
                )}
              </div>

              <span className="text-xs text-[var(--vf-muted)]">
                Practice sessions: {practiceCount}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ==================== TAB 2: RECOGNITION QUIZ ==================== */}
      {studioTab === "quiz" && (
        <section className="space-y-6">
          {/* Category Chooser */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quiz topic">
              {QUIZ_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={quizCategory === cat.id}
                  onClick={() => handleRestartQuiz(cat.id)}
                  className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                    quizCategory === cat.id
                      ? "bg-[var(--vf-gold-soft)] border border-[var(--vf-gold)]/60 text-[var(--vf-text)]"
                      : "border border-[var(--vf-border)] bg-[var(--vf-bg)]/70 text-[var(--vf-muted)] hover:text-[var(--vf-text)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleRestartQuiz(quizCategory)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border)] px-3.5 py-1.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>New 5-Question Round</span>
            </button>
          </div>

          {roundFinished ? (
            <div className="rounded-3xl vf-card p-8 text-center space-y-4 border border-[var(--vf-gold)]/45 max-w-2xl mx-auto">
              <Award className="h-10 w-10 text-[var(--vf-gold)] mx-auto" />
              <h2 className="font-serif-display text-3xl font-medium text-[var(--vf-text)]">
                Round Complete: {roundScore} / {quizQuestions.length}
              </h2>
              <p className="text-sm text-[var(--vf-muted)] max-w-md mx-auto leading-relaxed">
                {roundScore >= 4
                  ? "Strong recall! Every round locks biblical names, eras, and promises deeper into long-term memory."
                  : "Steady progress—review the explanations or practice in Quick Recall mode and try another 5-question round."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleRestartQuiz(quizCategory)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-5 py-2.5 text-xs font-medium hover:opacity-95"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Play Another Round</span>
                </button>
                <Link
                  href="/characters"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--vf-border-strong)] px-4 py-2.5 text-xs font-medium text-[var(--vf-text)] hover:border-[var(--vf-gold)]"
                >
                  <span>Browse 96 Characters</span>
                </Link>
              </div>
            </div>
          ) : (
            currentQuestion && (
              <div className="rounded-3xl vf-card p-6 sm:p-8 space-y-5 max-w-3xl mx-auto border border-[var(--vf-border)]">
                <div className="flex items-center justify-between text-xs text-[var(--vf-muted)]">
                  <span className="font-semibold uppercase tracking-wider text-[var(--vf-gold)]">
                    {currentQuestion.topic} · Question {qIndex + 1} of {quizQuestions.length}
                  </span>
                  <span>Score so far: {roundScore}</span>
                </div>

                <h2 className="font-serif-display text-xl sm:text-2xl font-medium text-[var(--vf-text)] leading-snug">
                  {currentQuestion.prompt}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt) => {
                    const picked = selectedOption === opt;
                    const isCorrect = opt === currentQuestion.answer;
                    let cls =
                      "border-[var(--vf-border)] bg-[var(--vf-surface)]/55 hover:border-[var(--vf-gold)] text-[var(--vf-text)]";
                    if (selectedOption !== null) {
                      if (isCorrect) {
                        cls =
                          "border-[var(--vf-sage)] bg-[var(--vf-sage-soft)] text-[var(--vf-text)] ring-1 ring-[var(--vf-sage)]";
                      } else if (picked && !isCorrect) {
                        cls =
                          "border-[var(--vf-crimson)] bg-[var(--vf-crimson-soft)] text-[var(--vf-text)]";
                      } else {
                        cls =
                          "border-[var(--vf-border)] opacity-60 text-[var(--vf-muted)]";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => handleSelectAnswer(opt)}
                        className={`min-h-[52px] rounded-2xl border p-4 text-left text-sm font-medium transition-all ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-2xl bg-[var(--vf-surface)]/75 border border-[var(--vf-border)] p-4 space-y-3">
                    <p className="text-xs sm:text-sm text-[var(--vf-text)] leading-relaxed">
                      <strong className="text-[var(--vf-forest)]">
                        {selectedOption === currentQuestion.answer
                          ? "Correct! "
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
                        <span>Read in Scripture</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--vf-forest)] text-[var(--vf-accent-text)] px-4 py-2 text-xs font-medium hover:opacity-95"
                      >
                        <span>
                          {qIndex + 1 >= quizQuestions.length ? "Finish Round" : "Next Question"}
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
